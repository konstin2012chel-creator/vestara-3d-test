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
for (const file of ['three.min.js', 'vehicles3d.js', 'vehicles3d-quality.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
}

const V = context.V3D;
function inspect(model, minMeshes, label) {
  assert.ok(model && model.isGroup, label + ' must be a Three.js Group');
  let meshes = 0;
  model.traverse(node => {
    if (!node.isMesh) return;
    meshes++;
    assert.ok(node.geometry && node.material, label + ' mesh needs geometry and material');
    const p = node.geometry.attributes.position;
    assert.ok(p && p.count > 0, label + ' geometry needs vertices');
    for (let i = 0; i < p.count; i++) {
      assert.ok(Number.isFinite(p.getX(i)) && Number.isFinite(p.getY(i)) && Number.isFinite(p.getZ(i)), label + ' has non-finite vertex data');
    }
    if (node.material.isMeshStandardMaterial) {
      assert.ok(node.material.normalMap, label + ' PBR material should carry a micro-normal map');
      assert.ok(node.material.roughnessMap, label + ' PBR material should carry roughness variation');
    }
  });
  assert.ok(meshes >= minMeshes, label + ' should keep sufficient geometry detail; got ' + meshes);
  model.updateMatrixWorld(true);
  const bounds = new context.THREE.Box3().setFromObject(model);
  const size = new context.THREE.Vector3();
  bounds.getSize(size);
  assert.ok([size.x, size.y, size.z].every(v => Number.isFinite(v) && v > 0), label + ' bounds must be finite');
  return meshes;
}

test('quality layer keeps the established public V3D API', () => {
  for (const name of ['car', 'cart', 'train', 'plane', 'unit']) assert.equal(typeof V[name], 'function');
  assert.equal(V.qualityInfo().level, 'high-detail-procedural');
});

test('road vehicles are era-aware and retain four independently animated wheels', () => {
  const eras = [[2, '1930s-saloon'], [3, '1945-utility-car'], [4, 'modern-road-car']];
  for (const [era, kind] of eras) {
    const car = V.car(0x536b83, era);
    inspect(car, 18, 'car era ' + era);
    assert.equal(car.userData.era, era);
    assert.equal(car.userData.kind, kind);
    assert.equal(car.userData.wh.length, 4);
    assert.ok(car.userData.wh.every(w => w.userData.keepDynamic));
  }
});

test('repeated instances share static geometry but keep animation nodes independent', () => {
  const first = V.car(0x536b83, 4);
  const second = V.car(0x536b83, 4);
  assert.notStrictEqual(first, second);
  assert.notStrictEqual(first.userData.wh[0], second.userData.wh[0]);
  assert.strictEqual(first.userData.wh[0].parent, first);
  assert.strictEqual(second.userData.wh[0].parent, second);
  const firstStatic = first.children.find(node => node.isMesh);
  const secondStatic = second.children.find(node => node.isMesh);
  assert.ok(firstStatic && secondStatic);
  assert.strictEqual(firstStatic.geometry, secondStatic.geometry);
  assert.strictEqual(firstStatic.material, secondStatic.material);

  const planeA = V.plane(1, 'f', 0x667755);
  const planeB = V.plane(1, 'f', 0x667755);
  assert.notStrictEqual(planeA.userData.pr, planeB.userData.pr);
  assert.strictEqual(planeA.userData.pr.parent, planeA);
  assert.strictEqual(planeB.userData.pr.parent, planeB);
});

test('railway wheels use steel while road vehicles retain rubber tyres', () => {
  const train = V.train(4, 0x536b83);
  const railWheel = train.userData.wh[0];
  const railMaterials = [];
  railWheel.traverse(node => { if (node.isMesh) railMaterials.push(node.material.name); });
  assert.equal(railWheel.userData.wheelMaterial, 'steel');
  assert.ok(railMaterials.includes('steel'));
  assert.ok(!railMaterials.includes('rubber'));

  const car = V.car(0x536b83, 4);
  const roadWheel = car.userData.wh[0];
  const roadMaterials = [];
  roadWheel.traverse(node => { if (node.isMesh) roadMaterials.push(node.material.name); });
  assert.equal(roadWheel.userData.wheelMaterial, 'rubber');
  assert.ok(roadMaterials.includes('rubber'));
});

test('historic trains include locomotive, carriages and period-appropriate wheelsets', () => {
  for (const era of [1, 2, 3]) {
    const train = V.train(era, 0x536b83);
    inspect(train, 80, 'train era ' + era);
    assert.equal(train.userData.era, era);
    assert.equal(train.userData.kind, 'steam-train');
    assert.ok(train.userData.wh.length >= 30);
    let passenger = 0, freight = 0;
    train.traverse(node => {
      if (node.userData && node.userData.kind === 'historical-passenger-coach') passenger++;
      if (node.userData && node.userData.kind === 'historical-freight-wagon') freight++;
    });
    assert.ok(passenger >= 2);
    if (era === 3) assert.equal(freight, 1);
  }
});

test('1930s streamliner has its own selectable type', () => {
  const train = V.train(2, 0x536b83, 'streamliner');
  assert.equal(train.userData.kind, '1930s-diesel-streamliner');
  inspect(train, 80, '1930s streamliner');
});

test('modern electric consist contains five railcars and 40 rotating wheel units', () => {
  const train = V.train(4, 0x536b83);
  inspect(train, 100, 'modern electric train');
  assert.equal(train.userData.kind, 'modern-electric-train');
  assert.equal(train.userData.wh.length, 40);
  let railcars = 0;
  train.traverse(node => { if (node.userData && node.userData.kind === 'modern-electric-railcar') railcars++; });
  assert.equal(railcars, 5);
});

test('aircraft build correctly for each era and preserve propeller animation hooks', () => {
  for (const era of [1, 2, 3, 4]) {
    for (const kind of ['f', 'b', 'c']) {
      const plane = V.plane(era, kind, 0x667755);
      inspect(plane, 8, 'aircraft ' + era + '/' + kind);
      assert.equal(plane.userData.era, era);
      assert.equal(plane.userData.kind, kind);
      assert.equal(plane.userData.quality, 'high-detail-procedural');
      if (era < 4) assert.ok(plane.userData.pr && plane.userData.pr.userData.keepDynamic);
      else assert.equal(plane.userData.pr, null);
    }
  }
  assert.ok(V.plane(1, 'f', 0x667755).userData.wingspan > 10);
});
