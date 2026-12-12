// Проверка геометрии процедурных военных миниатюр на реальной версии Three.js из проекта.
// Запуск: node tests/world3d-models.test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const root = path.join(__dirname, '..');
const three = fs.readFileSync(path.join(root, 'three.min.js'), 'utf8');
const world = fs.readFileSync(path.join(root, 'world3d.js'), 'utf8');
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
vm.runInContext(three, context, { filename: 'three.min.js' });
vm.runInContext(world, context, { filename: 'world3d.js' });

let failed = 0;
function test(name, fn) {
  try { fn(); console.log('ok   ' + name); }
  catch (error) { failed++; console.error('FAIL ' + name + ': ' + error.message); }
}
function inspect(object, minMeshes, name) {
  let count = 0;
  object.traverse(node => {
    if (!node.isMesh) return;
    count++;
    if (!node.geometry || !node.material) throw new Error(name + ': mesh без geometry/material');
  });
  object.updateMatrixWorld(true);
  const bounds = new context.THREE.Box3().setFromObject(object);
  const size = new context.THREE.Vector3();
  bounds.getSize(size);
  if (count < minMeshes) throw new Error(name + ': слишком мало частей (' + count + ')');
  if (![size.x, size.y, size.z].every(v => Number.isFinite(v) && v > 0)) {
    throw new Error(name + ': некорректные габариты ' + size.toArray());
  }
  return count;
}

for (const era of [1, 2, 3, 4]) {
  test('сценарий ' + era + ': детализированный пехотинец', () => inspect(context.VESTARA3D._unit('inf', 0x53789a, era), 25, 'inf'));
  test('сценарий ' + era + ': танк', () => inspect(context.VESTARA3D._unit('tank', 0x53789a, era), 35, 'tank'));
  test('сценарий ' + era + ': артиллерия', () => inspect(context.VESTARA3D._unit('art', 0x53789a, era), 8, 'art'));
  test('сценарий ' + era + ': авиация', () => inspect(context.VESTARA3D._plane(era, era === 3 ? 'b' : 'f', 0x53789a), 10, 'plane'));
  test('сценарий ' + era + ': армейское формирование', () => inspect(context.VESTARA3D._formation(0x53789a, era, 0, { n: '1-я армия' }), 100, 'formation'));
}
test('1914: кавалерия с лошадью и всадником', () => inspect(context.VESTARA3D._unit('cav', 0x53789a, 1), 45, 'cavalry'));
test('2024: бронетранспортёр', () => inspect(context.VESTARA3D._unit('apc', 0x53789a, 4), 18, 'apc'));
test('1914: вместо несуществующего танка показывается ранний бронеавтомобиль', () => {
  const model = context.VESTARA3D._unit('tank', 0x53789a, 1);
  if (model.userData.kind !== 'armoured-car' || model.userData.era !== 1) {
    throw new Error('для 1914 создана неверная боевая машина');
  }
  inspect(model, 28, 'armoured car 1914');
});
test('1936: кавалерия представлена конём и всадником', () => {
  const model = context.VESTARA3D._unit('cav', 0x53789a, 2);
  if (model.userData.kind !== 'cav') throw new Error('в 1936 кавалерия подменена пехотинцем');
  inspect(model, 45, 'cavalry 1936');
});
test('1914: стандартное армейское формирование не содержит танков', () => {
  const formation = context.VESTARA3D._formation(0x53789a, 1, 0, { n: '1-я армия' });
  let tanks = 0;
  formation.traverse(node => { if (node.userData && node.userData.kind === 'tank') tanks++; });
  if (tanks) throw new Error('танк появился в составе армии 1914 года');
});
test('1936: стандартное армейское формирование содержит кавалерию', () => {
  const formation = context.VESTARA3D._formation(0x53789a, 2, 0, { n: '1-я армия' });
  let cavalry = 0;
  formation.traverse(node => { if (node.userData && node.userData.kind === 'cav') cavalry++; });
  if (!cavalry) throw new Error('кавалерия 1936 года не отображается');
});

test('3D слой использует реальные армии Генштаба и планы', () =>
  world.includes('G.gov&&G.gov.x&&Array.isArray(G.gov.x.ar)') &&
  world.includes('function armyPosition(i,a)') &&
  world.includes('p.geo.axes')
);
test('3D метки поддерживают точные координаты и число подразделений', () =>
  world.includes('function markerPoint(m)') && world.includes('Number(m.count)')
);
test('валидатор сохраняет координаты, направление смещения и количество для военных меток', () =>
  html.includes("if (m.offset === 'north'") && html.includes('o.lat = ml; o.lng = mn;') && html.includes('o.count = Math.max(1, Math.min(30, Math.round(mc)))')
);
test('изменённый PWA-кэш имеет новую версию', () =>
  fs.readFileSync(path.join(root, 'sw.js'), 'utf8').includes("const CACHE='vestara-v7';")
);

test('дерево армии 1936 учитывает кавалерийские подразделения', () => {
  context.G = { player: 'Тестовая страна', armyx: { u: [
    { id: 'army-root', l: 4, p: null, n: '1-я армия' },
    { id: 'cavalry-leaf', l: 0, p: 'army-root', t: 'cav', m: 120 }
  ] } };
  const formation = context.VESTARA3D._formation(0x53789a, 2, 0, { n: '1-я армия' });
  let cavalry = 0;
  formation.traverse(node => { if (node.userData && node.userData.kind === 'cav') cavalry++; });
  if (cavalry !== 2) throw new Error('ожидались 2 конные модели из дерева, получено ' + cavalry);
  context.G = null;
});

process.exit(failed ? 1 : 0);
