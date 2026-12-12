/* Node smoke tests: node local-ai-recovery.test.js */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const source = fs.readFileSync(path.join(__dirname, 'local-ai.js'), 'utf8')
  .replace("import('https://esm.run/@mlc-ai/web-llm@0.2.89')", 'global.__importWebLLM()');

function makeContext(webllm) {
  const storage = {};
  const context = {
    console, Promise, Error, String, Object, Array, Math, RegExp, JSON,
    localStorage: {
      getItem: key => storage[key] || null,
      setItem: (key, value) => { storage[key] = value; }
    },
    document: { getElementById: () => null },
    navigator: { gpu: { requestAdapter: async () => ({}) } },
    __importWebLLM: async () => webllm,
    confirm: () => true,
    toast: () => {}
  };
  context.window = context;
  context.globalThis = context;
  vm.runInNewContext(source, context);
  return context;
}

function makeFactoryWebLLM(options = {}) {
  const attempts = [];
  const webllm = {
    prebuiltAppConfig: { model_list: [
      'Qwen3-4B-q4f16_1-MLC',
      'Qwen3-1.7B-q4f16_1-MLC',
      'Qwen3-0.6B-q4f16_1-MLC'
    ].map(model_id => ({ model_id })) },
    CreateMLCEngine: async modelId => {
      attempts.push(modelId);
      if (options.failLoad && options.failLoad(modelId)) throw options.failLoad(modelId);
      return {
        chat: { completions: { create: async () => {
          if (options.failCompletion && options.failCompletion()) throw options.failCompletion();
          return { choices: [{ message: { content: '{"ok":true}' } }] };
        } } },
        unload: async () => {}
      };
    }
  };
  return { webllm, attempts };
}

(async () => {
  // 1) GPU OOM during the first model load must downgrade 4B -> 1.7B.
  {
    const { webllm, attempts } = makeFactoryWebLLM({
      failLoad: modelId => modelId === 'Qwen3-4B-q4f16_1-MLC'
        ? new Error('Device was lost due to insufficient memory') : null
    });
    const context = makeContext(webllm);
    const output = await context.PAXLocalAI.generate('GPU fallback test');
    if (output !== '{"ok":true}') throw new Error('GPU fallback: unexpected output');
    const expected = 'Qwen3-4B-q4f16_1-MLC,Qwen3-1.7B-q4f16_1-MLC';
    if (attempts.join(',') !== expected) throw new Error('GPU fallback order failed: ' + attempts.join(','));
    if (context.PAXLocalAI.getModel() !== 'Qwen3-1.7B-q4f16_1-MLC') throw new Error('GPU fallback model not persisted');
  }

  // 2) Explicit MLCEngine.reload(model) must finish before completion is allowed.
  {
    const reloads = [];
    const webllm = {
      prebuiltAppConfig: { model_list: [
        'Qwen3-4B-q4f16_1-MLC', 'Qwen3-1.7B-q4f16_1-MLC', 'Qwen3-0.6B-q4f16_1-MLC'
      ].map(model_id => ({ model_id })) },
      MLCEngine: class {
        constructor() {
          this.loaded = false;
          this.chat = { completions: { create: async () => {
            if (!this.loaded) throw new Error('Model not loaded before trying to complete ChatCompletionRequest');
            return { choices: [{ message: { content: '{"reloaded":true}' } }] };
          } } };
        }
        async reload(modelId) { reloads.push(modelId); await Promise.resolve(); this.loaded = true; }
        async unload() { this.loaded = false; }
      }
    };
    const context = makeContext(webllm);
    const output = await context.PAXLocalAI.generate('Explicit reload test');
    if (output !== '{"reloaded":true}') throw new Error('Explicit reload: unexpected output');
    if (reloads.length !== 1 || reloads[0] !== 'Qwen3-4B-q4f16_1-MLC') throw new Error('MLCEngine.reload(model) was not called before completion');
  }

  // 3) A stale engine that says "Model not loaded" is recreated once before retrying.
  {
    let createCount = 0;
    let completionCount = 0;
    const webllm = {
      prebuiltAppConfig: { model_list: [
        'Qwen3-4B-q4f16_1-MLC', 'Qwen3-1.7B-q4f16_1-MLC', 'Qwen3-0.6B-q4f16_1-MLC'
      ].map(model_id => ({ model_id })) },
      CreateMLCEngine: async () => {
        createCount++;
        return {
          chat: { completions: { create: async () => {
            completionCount++;
            if (completionCount === 1) throw new Error('Model not loaded before trying to complete ChatCompletionRequest');
            return { choices: [{ message: { content: '{"recovered":true}' } }] };
          } } },
          unload: async () => {}
        };
      }
    };
    const context = makeContext(webllm);
    const output = await context.PAXLocalAI.generate('Stale state recovery test');
    if (output !== '{"recovered":true}') throw new Error('Stale-state recovery: unexpected output');
    if (createCount !== 2) throw new Error('Expected one fresh engine reload, got ' + createCount);
  }

  // 4) A completion that reports an already-disposed engine must be retried
  // with a fresh engine instance rather than surfaced as a fatal game error.
  {
    let createCount = 0;
    const webllm = {
      prebuiltAppConfig: { model_list: [
        'Qwen3-4B-q4f16_1-MLC', 'Qwen3-1.7B-q4f16_1-MLC', 'Qwen3-0.6B-q4f16_1-MLC'
      ].map(model_id => ({ model_id })) },
      CreateMLCEngine: async () => {
        createCount++;
        const thisEngine = createCount;
        return {
          chat: { completions: { create: async () => {
            if (thisEngine === 1) throw new Error('Object has already been disposed');
            return { choices: [{ message: { content: '{"disposedRecovered":true}' } }] };
          } } },
          unload: async () => {}
        };
      }
    };
    const context = makeContext(webllm);
    const output = await context.PAXLocalAI.generate('Disposed-engine recovery test');
    if (output !== '{"disposedRecovered":true}') throw new Error('Disposed-engine recovery: unexpected output');
    if (createCount !== 2) throw new Error('Disposed engine was not replaced exactly once; createCount=' + createCount);
  }

  // 5) Concurrent game requests must be serialized: WebLLM engine unload/reload
  // must never overlap an in-flight chat completion.
  {
    let active = 0;
    let maxActive = 0;
    let sequence = 0;
    const webllm = {
      prebuiltAppConfig: { model_list: [
        'Qwen3-4B-q4f16_1-MLC', 'Qwen3-1.7B-q4f16_1-MLC', 'Qwen3-0.6B-q4f16_1-MLC'
      ].map(model_id => ({ model_id })) },
      CreateMLCEngine: async () => ({
        chat: { completions: { create: async () => {
          active++;
          maxActive = Math.max(maxActive, active);
          const current = ++sequence;
          await Promise.resolve();
          await Promise.resolve();
          active--;
          return { choices: [{ message: { content: '{"request":' + current + '}' } }] };
        } } },
        unload: async () => {}
      })
    };
    const context = makeContext(webllm);
    const outputs = await Promise.all([
      context.PAXLocalAI.generate('Concurrent request A'),
      context.PAXLocalAI.generate('Concurrent request B')
    ]);
    if (outputs.length !== 2 || !outputs.every(value => /"request":\d+/.test(value))) {
      throw new Error('Serialized concurrent requests returned invalid outputs');
    }
    if (maxActive !== 1) throw new Error('WebLLM completions overlapped; maxActive=' + maxActive);
  }

  // 6) Manual repair deletes only the selected model cache, then downloads it again.
  {
    const { webllm, attempts } = makeFactoryWebLLM();
    const deleted = [];
    webllm.deleteModelAllInfoInCache = async (modelId, appConfig) => {
      deleted.push({ modelId, appConfig });
    };
    const context = makeContext(webllm);
    context.localStorage.setItem('vestara_game_save', '{\"important\":true}');
    context.PAXLocalAI.setModel('Qwen3-1.7B-q4f16_1-MLC');
    const repaired = await context.PAXLocalAI.repairFromSettings();
    if (!repaired) throw new Error('Manual repair did not complete');
    if (deleted.length !== 1 || deleted[0].modelId !== 'Qwen3-1.7B-q4f16_1-MLC') {
      throw new Error('Manual repair did not delete exactly the selected model cache');
    }
    if (attempts[0] !== 'Qwen3-1.7B-q4f16_1-MLC') throw new Error('Manual repair did not reload selected model');
    if (!context.PAXLocalAI.isLoaded()) throw new Error('Manual repair finished without a ready model');
    if (context.localStorage.getItem('vestara_game_save') !== '{\"important\":true}') {
      throw new Error('Manual repair modified the game save');
    }
  }

  // 7) Error diagnostics must explain GPU loss and browser storage exhaustion.
  {
    const context = makeContext(makeFactoryWebLLM().webllm);
    const gpuMessage = context.PAXLocalAI.describeError(new Error('Device was lost due to insufficient memory'));
    if (!gpuMessage.includes('видеопамяти') || !gpuMessage.includes('Что сделать')) {
      throw new Error('GPU diagnostic is not understandable');
    }
    const storageMessage = context.PAXLocalAI.describeError(new Error('QuotaExceededError: storage quota exceeded'));
    if (!storageMessage.includes('Недостаточно места') && !storageMessage.includes('недостаточно места')) {
      throw new Error('Storage diagnostic does not explain the cause');
    }
  }

  console.log('PASS: GPU fallback, explicit reload, stale/disposed-engine recovery, serialized requests, model-cache repair, and human-readable diagnostics.');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
