/* VESTARA — локальная языковая модель в браузере (WebLLM + WebGPU).
   Модель выполняется на устройстве игрока; внешний API-ключ и платный inference не нужны. */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'vestara_local_ai_model';
  var DEFAULT_MODEL = 'Qwen3-4B-q4f16_1-MLC';
  var MODEL_INFO = {
    'Qwen3-4B-q4f16_1-MLC': {
      title: 'Qwen3 4B — лучшее качество',
      memory: 'около 3,4 ГБ видеопамяти'
    },
    'Qwen3-1.7B-q4f16_1-MLC': {
      title: 'Qwen3 1.7B — для менее мощных ПК',
      memory: 'около 2,0 ГБ видеопамяти'
    },
    'Qwen3-0.6B-q4f16_1-MLC': {
      title: 'Qwen3 0.6B — самый лёгкий вариант',
      memory: 'около 1,4 ГБ видеопамяти'
    }
  };

  var selectedModel = DEFAULT_MODEL;
  var engine = null;
  var loadedModel = '';
  var enginePromise = null;
  var runtimePromise = null;
  var repairPromise = null;
  // WebLLM engines are not safe to unload while a completion is still using them.
  // Serialize all public engine operations (generation and manual load) to avoid
  // races where one request disposes the engine used by another request.
  var engineOperationQueue = Promise.resolve();
  var statusText = 'Модель ещё не загружена. Загрузка начнётся при первом запросе к ИИ.';
  var state = 'idle';

  try {
    var saved = localStorage.getItem(STORAGE_KEY);
    if (saved && MODEL_INFO[saved]) selectedModel = saved;
  } catch (e) { /* private browsing / storage disabled */ }

  function $(id) { return document.getElementById(id); }

  function setStatus(message, nextState) {
    statusText = String(message || '');
    if (nextState) state = nextState;

    var el = $('localAiStatus');
    if (el) el.textContent = statusText;

    var errorBox = $('localAiError');
    if (errorBox) {
      errorBox.hidden = state !== 'error';
      errorBox.textContent = state === 'error' ? statusText : '';
    }
    var repairButton = $('localAiRepairButton');
    if (repairButton) repairButton.disabled = state === 'loading';

    var recoveryModal = $('localAiRecoveryModal');
    var recoveryMessage = $('localAiRecoveryMessage');
    if (state === 'error' && recoveryModal) {
      if (recoveryMessage) recoveryMessage.textContent = statusText;
      recoveryModal.classList.remove('hidden');
    } else if ((state === 'loading' || state === 'ready') && recoveryModal) {
      recoveryModal.classList.add('hidden');
    }

    var loading = $('loading');
    if (loading && loading.classList.contains('show')) {
      var label = loading.querySelector('div:last-child');
      if (label && state === 'loading') label.textContent = statusText;
    }
  }

  function getModel() { return selectedModel; }
  function isLoaded() { return !!engine && loadedModel === selectedModel; }

  function setModel(modelId) {
    if (!MODEL_INFO[modelId]) throw new Error('Выбрана неизвестная локальная модель.');
    selectedModel = modelId;
    try { localStorage.setItem(STORAGE_KEY, modelId); } catch (e) { /* optional preference */ }
    if (loadedModel && loadedModel !== selectedModel) {
      setStatus('Выбрана ' + MODEL_INFO[selectedModel].title + '. Она будет загружена при следующем запросе.', 'idle');
    } else if (isLoaded()) {
      setStatus('Модель готова к работе: ' + MODEL_INFO[selectedModel].title + '.', 'ready');
    }
    return selectedModel;
  }

  function loadRuntime() {
    if (runtimePromise) return runtimePromise;
    runtimePromise = import('https://esm.run/@mlc-ai/web-llm@0.2.89').catch(function (err) {
      runtimePromise = null;
      throw new Error('Не удалось загрузить движок локального ИИ из CDN. Проверьте подключение к интернету и повторите попытку. ' + (err && err.message ? err.message : ''));
    });
    return runtimePromise;
  }

  var FALLBACK_ORDER = [
    'Qwen3-4B-q4f16_1-MLC',
    'Qwen3-1.7B-q4f16_1-MLC',
    'Qwen3-0.6B-q4f16_1-MLC'
  ];

  function errorMessage(err) {
    return String(err && (err.message || err) || '');
  }

  function diagnoseError(err) {
    if (err && err.vestaraFriendly) return err.message;
    var raw = errorMessage(err).replace(/\s+/g, ' ').trim();
    var lower = raw.toLowerCase();
    var reason = '';
    var action = '';

    if (!global.navigator || !global.navigator.gpu) {
      reason = 'Браузер не предоставляет WebGPU — локальная модель не может использовать видеокарту.';
      action = 'Откройте актуальный Chrome или Edge, включите аппаратное ускорение в настройках браузера и перезапустите его. Либо выберите собственный API в настройках VESTARA.';
    } else if (/shader[- ]f16|float16|f16.*not supported|unsupported.*f16/i.test(raw)) {
      reason = 'Видеокарта или её драйвер не поддерживает нужный режим вычислений (shader-f16), который требуется выбранной сборке модели.';
      action = 'Обновите драйвер видеокарты или попробуйте более совместимый браузер. Если проблема остаётся, используйте собственный API.';
    } else if (/device\s+was\s+lost|gpudevicelost|device\s+lost|insufficient\s+memory|out\s+of\s+memory|allocation\s+failed|gpu.*memory/i.test(raw)) {
      reason = 'Браузер потерял доступ к видеокарте: вероятно, не хватило видеопамяти или графический драйвер сбросил устройство.';
      action = 'Закройте игры и тяжёлые вкладки, перезапустите браузер и выберите Qwen3 1.7B или 0.6B. Для повторной загрузки повреждённой модели нажмите «Восстановить ИИ».';
    } else if (/quota|storage\s+full|disk\s+full|no\s+space|exceeded.*storage/i.test(raw)) {
      reason = 'В браузере недостаточно места для сохранения файлов модели.';
      action = 'Освободите место на диске и в хранилище сайта, затем нажмите «Восстановить ИИ». Сохранения игры эта операция не удаляет.';
    } else if (/failed\s+to\s+fetch|networkerror|network\s+error|err_internet_disconnected|err_name_not_resolved|err_connection|load\s+failed|fetch.*failed/i.test(raw)) {
      reason = 'Не удалось скачать файлы модели: соединение с сервером модели или CDN прервалось либо заблокировано.';
      action = 'Проверьте интернет, отключите блокирующее расширение/VPN для проверки и повторите загрузку. Уже скачанные файлы игры и сохранения не затрагиваются.';
    } else if (/integrity|checksum|corrupt|unexpected end|invalid.*cache|cache.*invalid|failed.*decode/i.test(raw)) {
      reason = 'Файлы модели в браузерном кэше повреждены или скачаны не полностью.';
      action = 'Нажмите «Восстановить ИИ»: VESTARA удалит кэш только выбранной модели и скачает её заново.';
    } else if (/object\s+has\s+already\s+been\s+disposed|already\s+disposed|model\s+(?:is\s+)?not\s+loaded/i.test(raw)) {
      reason = 'Внутренний движок ИИ потерял загруженную модель или использовал уже закрытый экземпляр.';
      action = 'Нажмите «Восстановить ИИ», чтобы удалить локальный кэш выбранной модели и загрузить её заново. Если повторится, выберите модель меньшего размера.';
    } else if (/webgpu|adapter|gpu/i.test(lower)) {
      reason = 'Не удалось подготовить графический ускоритель для локальной модели.';
      action = 'Обновите Chrome/Edge и драйвер видеокарты, включите аппаратное ускорение и попробуйте Qwen3 0.6B.';
    } else {
      reason = raw ? 'Движок локального ИИ вернул ошибку, которую не удалось отнести к стандартным причинам.' : 'Причина не передана браузером.';
      action = 'Нажмите «Восстановить ИИ», чтобы удалить и заново скачать выбранную модель. Если ошибка повторится, переключитесь на собственный API.';
    }

    return 'Не удалось запустить бесплатный ИИ.\nПричина: ' + reason + '\nЧто сделать: ' + action +
      (raw ? '\nТехническая деталь: ' + raw.slice(0, 260) : '');
  }

  function friendlyError(err) {
    var wrapped = new Error(diagnoseError(err));
    wrapped.name = 'VESTARALocalAIError';
    wrapped.vestaraFriendly = true;
    wrapped.cause = err;
    return wrapped;
  }

  function isGpuLostError(err) {
    var message = errorMessage(err);
    return /device\s+was\s+lost|GPUDeviceLost|device\s+lost|insufficient\s+memory|out\s+of\s+memory|allocation\s+failed|GPU\s+.*lost/i.test(message);
  }

  // WebLLM can retain a JS engine object after its internal model/device state was lost.
  // In that case the next completion reports "Model not loaded" rather than GPUDeviceLost.
  function isModelNotLoadedError(err) {
    return /model\s+(?:is\s+)?not\s+loaded|ModelNotLoadedError|load(?:ing)?\s+the\s+model\s+before\s+trying\s+to\s+complete/i.test(errorMessage(err));
  }

  function isDisposedEngineError(err) {
    return /object\s+has\s+already\s+been\s+disposed|already\s+disposed|disposed\s+object|object.*disposed/i.test(errorMessage(err));
  }

  function isRecoverableEngineError(err) {
    return isGpuLostError(err) || isModelNotLoadedError(err) || isDisposedEngineError(err);
  }

  function enqueueEngineOperation(operation) {
    // Keep the queue usable even when an operation rejects. The caller still
    // receives its own rejection through `result`.
    var result = engineOperationQueue.then(operation, operation);
    engineOperationQueue = result.then(function () {}, function () {});
    return result;
  }

  async function createLoadedEngine(webllm, modelId, config) {
    // Use the explicit reload() lifecycle so readiness is tied to the completed model load.
    if (typeof webllm.MLCEngine === 'function') {
      var instance = new webllm.MLCEngine(config);
      try {
        if (typeof instance.reload !== 'function') throw new Error('WebLLM MLCEngine does not expose reload().');
        await instance.reload(modelId);
        if (!instance.chat || !instance.chat.completions || typeof instance.chat.completions.create !== 'function') {
          throw new Error('WebLLM завершил загрузку, но интерфейс chat.completions недоступен.');
        }
        return instance;
      } catch (err) {
        if (instance && typeof instance.unload === 'function') {
          try { await instance.unload(); } catch (cleanupError) { /* ignore cleanup after failed reload */ }
        }
        throw err;
      }
    }

    // Compatibility fallback for WebLLM builds that only expose the factory.
    if (typeof webllm.CreateMLCEngine === 'function') {
      var created = await webllm.CreateMLCEngine(modelId, config);
      if (!created || !created.chat || !created.chat.completions || typeof created.chat.completions.create !== 'function') {
        throw new Error('WebLLM не вернул готовый интерфейс chat.completions.');
      }
      return created;
    }
    throw new Error('Загруженный модуль WebLLM не содержит MLCEngine или CreateMLCEngine.');
  }

  async function disposeEngine() {
    var old = engine;
    engine = null;
    loadedModel = '';
    if (old && typeof old.unload === 'function') {
      try { await old.unload(); } catch (e) { /* device may already be gone */ }
    }
  }

  function nextSmallerModel(modelId) {
    var index = FALLBACK_ORDER.indexOf(modelId);
    return index >= 0 && index < FALLBACK_ORDER.length - 1 ? FALLBACK_ORDER[index + 1] : '';
  }

  function persistModel(modelId) {
    selectedModel = modelId;
    try { localStorage.setItem(STORAGE_KEY, modelId); } catch (e) { /* optional preference */ }
  }

  async function load() {
    if (isLoaded()) return engine;
    if (enginePromise) return enginePromise;

    enginePromise = (async function () {
      if (!global.navigator || !global.navigator.gpu) {
        throw new Error('В этом браузере нет WebGPU. Откройте актуальный Chrome или Edge с включённым аппаратным ускорением.');
      }

      var webllm = await loadRuntime();
      var modelAtStart = selectedModel;
      var candidate = modelAtStart;
      while (candidate) {
        try {
          setStatus('Проверка графического ускорителя…', 'loading');
          var adapter = await global.navigator.gpu.requestAdapter();
          if (!adapter) throw new Error('WebGPU не нашёл совместимый графический ускоритель.');

          var exists = webllm.prebuiltAppConfig && webllm.prebuiltAppConfig.model_list &&
            webllm.prebuiltAppConfig.model_list.some(function (item) { return item.model_id === candidate; });
          if (!exists) throw new Error('Выбранная модель отсутствует в текущей сборке WebLLM: ' + candidate);

          await disposeEngine();
          var config = {
            initProgressCallback: function (progress) {
              var message = progress && progress.text ? progress.text : 'Загрузка локальной модели…';
              setStatus(message, 'loading');
            }
          };
          setStatus('Подготовка ' + MODEL_INFO[candidate].title + ' (' + MODEL_INFO[candidate].memory + '). Первый запуск скачает файлы модели.', 'loading');
          var loadedEngine = await createLoadedEngine(webllm, candidate, config);
          // Publish the engine only after reload(modelId) has resolved successfully.
          engine = loadedEngine;
          loadedModel = candidate;
          if (candidate !== modelAtStart) {
            persistModel(candidate);
            setStatus('Исходная модель не поместилась в память GPU. Автоматически выбрана более лёгкая: ' + MODEL_INFO[candidate].title + '.', 'ready');
          } else {
            setStatus('Локальный ИИ готов: ' + MODEL_INFO[loadedModel].title + '. Запросы выполняются на этом устройстве.', 'ready');
          }
          return engine;
        } catch (err) {
          await disposeEngine();
          var smaller = nextSmallerModel(candidate);
          if (!isRecoverableEngineError(err) || !smaller) throw err;
          candidate = smaller;
          persistModel(candidate);
          setStatus('Видеопамяти не хватило. Переключаюсь на более лёгкую модель: ' + MODEL_INFO[candidate].title + '…', 'loading');
        }
      }
      throw new Error('Не удалось подобрать модель для доступной видеопамяти.');
    })();

    try {
      return await enginePromise;
    } catch (err) {
      state = 'error';
      var friendly = friendlyError(err);
      setStatus(friendly.message, 'error');
      throw friendly;
    } finally {
      enginePromise = null;
    }
  }

  async function generateInternal(promptText) {
    var attempts = 0;
    var sameModelReloadAttempted = false;
    while (attempts < FALLBACK_ORDER.length * 2) {
      var activeEngine = await load();
      setStatus('Локальная модель обрабатывает запрос…', 'loading');
      try {
        var result = await activeEngine.chat.completions.create({
          // A single-model WebLLM engine already knows its loaded model; do not
          // pass a model selector that may refer to a stale/unloaded model id.
          messages: [
            {
              role: 'system',
              content: 'Ты — игровой ИИ-движок геополитической стратегии VESTARA. Внимательно выполняй инструкции запроса. Для игровых ходов возвращай только один корректный JSON-объект по заданной схеме, без Markdown, пояснений и текста до или после объекта. Не выдумывай несуществующие страны и не смешивай эпохи. Отвечай по-русски, кроме явно запрошенных английских image_prompt.'
            },
            { role: 'user', content: String(promptText || '') }
          ],
          temperature: 0.35,
          top_p: 0.85,
          max_tokens: 4096,
          stream: false,
          extra_body: { enable_thinking: false }
        });
        var content = result && result.choices && result.choices[0] && result.choices[0].message
          ? result.choices[0].message.content : '';
        if (Array.isArray(content)) content = content.map(function (part) { return part && part.text || ''; }).join('');
        content = String(content || '').trim();
        if (!content) throw new Error('Локальная модель вернула пустой ответ. Повторите запрос.');
        setStatus('Локальный ИИ готов к следующему запросу.', 'ready');
        return content;
      } catch (err) {
        if (!isRecoverableEngineError(err)) {
          var friendlyGenerationError = friendlyError(err);
          setStatus(friendlyGenerationError.message, 'error');
          throw friendlyGenerationError;
        }

        var failedModel = loadedModel || selectedModel;
        await disposeEngine();
        attempts++;

        // A stale engine can lose its internal model without a GPUDeviceLost event.
        // Retry the same model once with a fresh MLCEngine before downgrading quality.
        if ((isModelNotLoadedError(err) || isDisposedEngineError(err)) && !sameModelReloadAttempted) {
          sameModelReloadAttempted = true;
          setStatus(isDisposedEngineError(err)
            ? 'Движок был уничтожен во время запроса. Создаю новый экземпляр модели…'
            : 'Модель была выгружена из памяти. Повторно загружаю её перед запросом…', 'loading');
          continue;
        }

        var smaller = nextSmallerModel(failedModel);
        if (smaller) {
          persistModel(smaller);
          sameModelReloadAttempted = false;
          setStatus((isGpuLostError(err) ? 'GPU потерял устройство. ' : 'Не удалось восстановить состояние модели. ') +
            'Перезапускаю ИИ на более лёгкой модели: ' + MODEL_INFO[smaller].title + '…', 'loading');
          continue;
        }

        var finalRecoveryError = friendlyError(err);
        setStatus('Локальный ИИ не смог восстановиться даже на самой лёгкой модели.\n' + finalRecoveryError.message, 'error');
        throw finalRecoveryError;
      }
    }
    throw new Error('Не удалось восстановить локальный ИИ после нескольких попыток загрузки.');
  }

  function generate(promptText) {
    return enqueueEngineOperation(function () { return generateInternal(promptText); });
  }

  function loadFromSettings() {
    if (typeof global.noteVESTARALocalAIAccepted === 'function') global.noteVESTARALocalAIAccepted();
    enqueueEngineOperation(function () { return load(); }).then(function () {
      if (typeof global.toast === 'function') global.toast('Локальный ИИ загружен и готов к игре.');
    }).catch(function (err) {
      if (typeof global.toast === 'function') global.toast(err && err.message ? err.message : 'Не удалось загрузить локальную модель.');
    });
  }

  function repairFromSettings() {
    if (repairPromise) return repairPromise;
    var modelToRepair = selectedModel;
    var confirmed = typeof global.confirm !== 'function' || global.confirm(
      'VESTARA удалит файлы только выбранной локальной модели (' + modelToRepair + ') из хранилища этого браузера и скачает их заново. ' +
      'Сохранения игры, аккаунт и настройки API останутся нетронутыми. Продолжить?'
    );
    if (!confirmed) return Promise.resolve(false);

    // If repair was started from the in-game error dialog, open settings so the
    // user can watch download progress and still see the selected model.
    var settingsPanel = $('settingsModal');
    if (settingsPanel && settingsPanel.classList.contains('hidden')) {
      var settingsButton = $('btn-settings');
      if (settingsButton && typeof settingsButton.click === 'function') settingsButton.click();
      else settingsPanel.classList.remove('hidden');
    }

    repairPromise = enqueueEngineOperation(async function () {
      setStatus('Шаг 1 из 3: безопасно останавливаю локальную модель…', 'loading');
      await disposeEngine();
      enginePromise = null;

      setStatus('Шаг 2 из 3: удаляю кэш выбранной модели из браузера…', 'loading');
      var webllm = await loadRuntime();
      if (typeof webllm.deleteModelAllInfoInCache !== 'function') {
        throw new Error('Подключённая версия WebLLM не предоставляет функцию удаления кэша модели. Обновите страницу и повторите попытку.');
      }
      await webllm.deleteModelAllInfoInCache(modelToRepair, webllm.prebuiltAppConfig);

      setStatus('Шаг 3 из 3: файлы удалены. Скачиваю модель заново — не закрывайте вкладку…', 'loading');
      await load();
      var actualModel = loadedModel || modelToRepair;
      setStatus(actualModel === modelToRepair
        ? 'ИИ восстановлен: модель удалена из браузерного кэша и скачана заново. Сохранения игры не затронуты.'
        : 'Исходная модель не подошла этому компьютеру. ИИ восстановлен на более лёгкой модели: ' + MODEL_INFO[actualModel].title + '.', 'ready');
      if (typeof global.toast === 'function') global.toast('ИИ восстановлен. Модель загружена заново.');
      return true;
    }).catch(function (err) {
      var friendly = friendlyError(err);
      setStatus('Восстановление ИИ не завершено.\n' + friendly.message, 'error');
      if (typeof global.toast === 'function') global.toast('Не удалось восстановить ИИ. ' + friendly.message);
      return false;
    }).finally(function () {
      repairPromise = null;
      var button = $('localAiRepairButton');
      if (button) button.disabled = false;
    });
    return repairPromise;
  }

  function initSettings() {
    var select = $('localAiModel');
    if (select) {
      select.value = selectedModel;
      select.addEventListener('change', function () {
        try { setModel(select.value); }
        catch (err) { setStatus(err.message, 'error'); }
      });
    }
    var status = $('localAiStatus');
    if (status) status.textContent = isLoaded() ? 'Локальный ИИ уже загружен и готов к работе.' : statusText;
  }

  global.PAXLocalAI = {
    getModel: getModel,
    setModel: setModel,
    load: function () { return enqueueEngineOperation(function () { return load(); }); },
    generate: generate,
    loadFromSettings: loadFromSettings,
    repairFromSettings: repairFromSettings,
    describeError: diagnoseError,
    initSettings: initSettings,
    isLoaded: isLoaded,
    getStatus: function () { return statusText; },
    models: MODEL_INFO
  };
})(window);
