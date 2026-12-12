const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = __dirname;
const context = {
  console,
  setInterval: () => 0,
  clearInterval: () => {},
  requestAnimationFrame: () => 0,
  cancelAnimationFrame: () => {},
  performance: { now: () => 0 },
  document: { createElement: () => ({ getContext: () => ({}) }) }
};
context.window = context;
context.self = context;
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root, 'three.min.js'), 'utf8'), context, { filename: 'three.min.js' });
vm.runInContext(fs.readFileSync(path.join(root, 'vehicles3d.js'), 'utf8'), context, { filename: 'vehicles3d.js' });

test('V3D keeps the original public API', () => {
  for (const name of ['car', 'cart', 'train', 'plane', 'unit']) assert.equal(typeof context.V3D[name], 'function');
});

test('infantry models build for all four eras', () => {
  for (const era of [1, 2, 3, 4]) {
    const model = context.V3D.unit('inf', 0x667755, era);
    assert.ok(model && model.isGroup);
    assert.ok(model.children.length > 0);
  }
});

test('aircraft models build for all eras and classes', () => {
  for (const era of [1, 2, 3, 4]) {
    for (const kind of ['a', 'b', 'c']) {
      const model = context.V3D.plane(era, kind, 0x667755);
      assert.ok(model && model.isGroup);
      assert.ok(model.children.length > 0);
    }
  }
});

test('1914 armoured vehicle is not represented as a tank', () => {
  const model = context.V3D.unit('tank', 0x667755, 1);
  assert.equal(model.userData.kind, 'armoured-car');
});

test('later tank models retain a separate rotating running gear', () => {
  for (const era of [2, 3, 4]) {
    const model = context.V3D.unit('tank', 0x667755, era);
    assert.equal(model.userData.kind, 'tank');
    assert.ok(Array.isArray(model.userData.wh));
    assert.ok(model.userData.wh.length >= 8);
  }
});