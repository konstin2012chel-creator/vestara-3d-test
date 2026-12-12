// Историческая корректность транспортных миниатюр в сценариях VESTARA.
// Запуск: node tests/world3d-transport.test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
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
  if (count < minMeshes) throw new Error(name + ': недостаточно деталей (' + count + ' mesh)');
  if (![size.x, size.y, size.z].every(v => Number.isFinite(v) && v > 0)) {
    throw new Error(name + ': некорректные габариты ' + size.toArray());
  }
  return count;
}
const api = context.VESTARA3D;

const expected = {
  1: ['touring1914', 'roadster1914', 'horseCarriage', 'delivery1914'],
  2: ['sedan1936', 'bus1936', 'lorry1936', 'coupe1936'],
  3: ['jeep1945', 'militaryTruck1945', 'staffCar1945'],
  4: ['sedan2024', 'suv2024', 'bus2024', 'van2024', 'delivery2024']
};
for (const era of [1, 2, 3, 4]) {
  test('сценарий ' + era + ': выбирает только свой транспортный набор', () => {
    const types = api._streetTypes(era);
    for (const type of expected[era]) {
      if (!types.includes(type)) throw new Error('нет типа ' + type + ': ' + types.join(', '));
    }
    if (era === 1 && types.some(t => /2024|jeep|suv|van/i.test(t))) throw new Error('современный транспорт в 1914');
    if (era === 1 && types.filter(t => t === 'horseCarriage').length < 2) throw new Error('в 1914 слишком мало конных экипажей');
    if (era < 4 && types.some(t => /2024|suv|van/i.test(t))) throw new Error('современный транспорт в исторической эпохе');
    if (era === 4 && types.some(t => /1914|1936|1945|jeep|horse/i.test(t))) throw new Error('устаревший транспорт в 2024');
  });
  test('сценарий ' + era + ': поезд имеет соответствующую конструкцию', () => {
    const train = api._train(era, 0x536b83);
    const count = inspect(train, 100, 'train ' + era);
    if (train.userData.era !== era) throw new Error('неверная эпоха поезда');
    if (era < 4 && train.userData.kind !== 'steam-train') throw new Error('ожидался паровозный состав');
    if (era === 4 && train.userData.kind !== 'modern-electric-train') throw new Error('ожидался современный электрический состав');
    if (count < 100) throw new Error('поезд слишком простой');
  });
  for (const type of expected[era]) {
    test('сценарий ' + era + ': детализированная модель ' + type, () => {
      const model = api._street(era, type, 0x52654b);
      if (model.userData.era !== era) throw new Error('модель не привязана к эпохе');
      if (model.userData.vehicleType !== type) throw new Error('модель неверного типа: ' + model.userData.vehicleType);
      inspect(model, 12, type);
    });
  }
}
test('1914: паровоз, тендер и пассажирские вагоны', () => {
  const train = api._train(1, 0x536b83);
  let locomotive = 0, coaches = 0;
  train.traverse(node => {
    if (node.userData && node.userData.kind === 'steam-locomotive') locomotive++;
    if (node.userData && node.userData.kind === 'historical-passenger-coach') coaches++;
  });
  if (!locomotive || coaches < 2) throw new Error('не хватает паровоза или исторических вагонов');
});
test('1936: редкий обтекаемый дизель-поезд доступен отдельно от паровозного состава', () => {
  const train = api._train(2, 0x536b83, 'streamliner');
  if (train.userData.kind !== '1930s-diesel-streamliner') throw new Error('неверный тип поезда 1936');
  const count = inspect(train, 90, '1936 streamliner');
  if (count < 90) throw new Error('слишком мало деталей у streamliner');
});
test('1945: состав содержит грузовой военный вагон', () => {
  const train = api._train(3, 0x536b83);
  let freight = 0;
  train.traverse(node => { if (node.userData && node.userData.kind === 'historical-freight-wagon') freight++; });
  if (!freight) throw new Error('нет грузового/военного вагона');
});
test('2024: в составе есть современные вагоны и токосъёмное оборудование', () => {
  const train = api._train(4, 0x536b83);
  let cars = 0, equipment = 0;
  train.traverse(node => { if (node.userData && node.userData.kind === 'modern-electric-railcar') cars++; });
  train.traverse(node => { if (node.isMesh && node.geometry && node.position.z > 3.2) equipment++; });
  if (cars !== 5) throw new Error('ожидалось 5 современных вагонов, получено ' + cars);
  if (!equipment) throw new Error('нет оборудования на крыше');
});

process.exit(failed ? 1 : 0);
