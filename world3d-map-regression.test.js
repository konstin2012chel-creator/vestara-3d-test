// Регрессии 3D-маркеров и географической подложки карты.
// Запуск: node tests/world3d-map-regression.test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const three = fs.readFileSync(path.join(root, 'three.min.js'), 'utf8');
const world = fs.readFileSync(path.join(root, 'world3d.js'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');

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

for (const era of [1, 2, 3, 4]) {
  test('сценарий ' + era + ': маркер армейской части имеет безопасный массив эффектов', () => {
    const group = context.VESTARA3D._unitMarker({ count: 6, pc: 0x56789a, n: '1-я армия' }, era);
    if (!group || !group.userData || !Array.isArray(group.userData.fl)) {
      throw new Error('unitMarkerGroup не создал userData.fl');
    }
    group.traverse(node => {
      if (node.isMesh && (!node.geometry || !node.material)) throw new Error('неполная геометрия модели');
    });
  });
  test('сценарий ' + era + ': маркер боя имеет массив эффектов', () => {
    const group = context.VESTARA3D._battleGroup({ n: 'фронт', pc: 0x56789a, ec: 0x995544, count: 6 }, era);
    if (!group || !group.userData || !Array.isArray(group.userData.fl)) {
      throw new Error('battleGroup не создал userData.fl');
    }
  });
}

test('цикл 3D-рендера не вызывает forEach у отсутствующих массивов маркера', () => {
  if (!world.includes('Array.isArray(r.g.userData.fl)?r.g.userData.fl:[]')) {
    throw new Error('нет защиты массива вспышек WR');
  }
  if (!world.includes('Array.isArray(d.g.userData.rot)?d.g.userData.rot:[]')) {
    throw new Error('нет защиты вращающихся элементов DR');
  }
});

test('карта использует актуальную географическую подложку OSM', () => {
  if (!html.includes("https://tile.openstreetmap.org/{z}/{x}/{y}.png")) {
    throw new Error('OSM tile URL отсутствует');
  }
  if (!html.includes('OpenStreetMap contributors')) throw new Error('нет видимой атрибуции OSM');
  if (!html.includes('paxBaseMap')) throw new Error('отдельный слой подложки отсутствует');
  if (html.includes('https://server.arcgisonline.com/ArcGIS/rest/services/World_Physical_Map/MapServer/tile/')) {
    throw new Error('остался выводимый из эксплуатации Esri World Physical Map');
  }
});

test('подложка рисуется ниже исторических границ и не предзагружает карты', () => {
  if (!html.includes("pn.style.zIndex = 180") || !html.includes("map.getPane('graticule').style.zIndex = 250") || !html.includes("map.getPane('coastglow').style.zIndex = 300")) {
    throw new Error('неверный порядок слоёв подложки и сетки');
  }
  if (!html.includes('keepBuffer:2, updateWhenIdle:true, updateWhenZooming:false')) {
    throw new Error('не включён щадящий режим загрузки тайлов');
  }
});

test('PWA обновляет старую версию карты и 3D-скрипта', () => {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  if (!sw.includes("const CACHE='vestara-v7';")) throw new Error('PWA cache не обновлён до v7');
});

process.exit(failed ? 1 : 0);
