/* VESTARA 3D QUALITY PASS — detailed, era-aware transport models.
   Additive override for V3D.car/train/plane; keeps the original public API and fallback units.
   Uses native Three.js r149 geometry/materials only; no external runtime dependency. */
(function () {
  'use strict';
  var T = window.THREE, V = window.V3D;
  if (!T || !V) return;

  var PI = Math.PI, MAT = Object.create(null), TEX = Object.create(null);
  function microTexture(kind, normal) {
    var key = kind + (normal ? ':normal' : ':rough');
    if (TEX[key]) return TEX[key];
    var size = 64, data = new Uint8Array(size * size * 3), seed = 173 + kind.length * 97;
    function noise() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (var y = 0; y < size; y++) for (var x = 0; x < size; x++) {
      var i = (y * size + x) * 3, n = noise() - .5;
      if (normal) {
        var grain = kind === 'fabric' ? 4 : kind === 'wood' ? 2.8 : 1.4;
        data[i] = Math.max(0, Math.min(255, 128 + n * grain * 2));
        data[i + 1] = Math.max(0, Math.min(255, 128 + (noise() - .5) * grain * 2));
        data[i + 2] = 252;
      } else {
        var value = kind === 'metal' || kind === 'chrome' || kind === 'steel' ? 205 : kind === 'rubber' || kind === 'fabric' ? 228 : 214;
        value += n * (kind === 'fabric' ? 58 : 26);
        data[i] = data[i + 1] = data[i + 2] = Math.max(0, Math.min(255, value));
      }
    }
    var tex = new T.DataTexture(data, size, size, T.RGBFormat);
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    tex.magFilter = T.LinearFilter;
    tex.minFilter = T.LinearMipmapLinearFilter;
    tex.generateMipmaps = true;
    tex.needsUpdate = true;
    tex.repeat.set(kind === 'fabric' ? 2 : 4, kind === 'fabric' ? 2 : 4);
    TEX[key] = tex;
    return tex;
  }
  function material(kind, color) {
    var key = kind + ':' + color;
    if (MAT[key]) return MAT[key];
    var opts = {
      paint: [0.34, 0.58], metal: [0.36, 0.72], chrome: [0.22, 0.9],
      rubber: [0.94, 0.02], glass: [0.16, 0.04], fabric: [0.9, 0.0],
      wood: [0.82, 0.0], steel: [0.48, 0.78], lamp: [0.18, 0.12],
      stripe: [0.4, 0.35], interior: [0.88, 0.0]
    }[kind] || [0.6, 0.15];
    var p = {
      color: color, roughness: opts[0], metalness: opts[1],
      normalMap: microTexture(kind, true),
      roughnessMap: microTexture(kind, false)
    };
    if (kind === 'glass') {
      p.transparent = true; p.opacity = 0.52; p.side = T.DoubleSide;
    }
    if (kind === 'lamp') {
      p.emissive = color; p.emissiveIntensity = 0.22;
    }
    MAT[key] = T.MeshStandardMaterial
      ? new T.MeshStandardMaterial(p)
      : new T.MeshPhongMaterial({ color: color, specular: kind === 'metal' || kind === 'chrome' ? 0x777777 : 0x282828, shininess: kind === 'chrome' ? 110 : 36, normalMap: p.normalMap, transparent: !!p.transparent, opacity: p.opacity === undefined ? 1 : p.opacity, side: p.side });
    return MAT[key];
  }
  function box(g, w, d, h, c, x, y, z, kind, rx, ry, rz) {
    var m = new T.Mesh(new T.BoxGeometry(w, d, h), material(kind || 'paint', c));
    m.position.set(x || 0, y || 0, z || 0);
    m.rotation.set(rx || 0, ry || 0, rz || 0);
    g.add(m); return m;
  }
  function rounded(g, w, d, h, r, c, x, y, z, kind) {
    var rr = Math.max(0.025, Math.min(r, w * 0.22, d * 0.22, h * 0.3));
    var s = new T.Shape();
    s.moveTo(-w/2 + rr, -d/2);
    s.lineTo(w/2 - rr, -d/2); s.quadraticCurveTo(w/2, -d/2, w/2, -d/2 + rr);
    s.lineTo(w/2, d/2 - rr); s.quadraticCurveTo(w/2, d/2, w/2 - rr, d/2);
    s.lineTo(-w/2 + rr, d/2); s.quadraticCurveTo(-w/2, d/2, -w/2, d/2 - rr);
    s.lineTo(-w/2, -d/2 + rr); s.quadraticCurveTo(-w/2, -d/2, -w/2 + rr, -d/2);
    var geo = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: Math.min(rr * .22, .06), bevelThickness: Math.min(rr * .22, .06), curveSegments: 8 });
    geo.translate(0, 0, -h/2);
    var m = new T.Mesh(geo, material(kind || 'paint', c));
    m.position.set(x || 0, y || 0, z || 0); g.add(m); return m;
  }
  function sphere(g, rx, ry, rz, c, x, y, z, kind) {
    var m = new T.Mesh(new T.SphereGeometry(1, 24, 16), material(kind || 'paint', c));
    m.scale.set(rx, ry, rz); m.position.set(x, y, z); g.add(m); return m;
  }
  function cylinder(g, r1, r2, len, c, x, y, z, axis, kind, segments) {
    var m = new T.Mesh(new T.CylinderGeometry(r1, r2, len, segments || 24, 1), material(kind || 'metal', c));
    if (axis === 'x') m.rotation.z = -PI / 2;
    else if (axis === 'z') m.rotation.x = PI / 2;
    m.position.set(x || 0, y || 0, z || 0); g.add(m); return m;
  }
  function rod(g, a, b, radius, c, kind) {
    var A = new T.Vector3(a[0], a[1], a[2]), B = new T.Vector3(b[0], b[1], b[2]);
    var d = new T.Vector3().subVectors(B, A);
    var m = new T.Mesh(new T.CylinderGeometry(radius, radius, d.length(), 10), material(kind || 'steel', c));
    m.position.copy(A).add(B).multiplyScalar(.5);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize());
    g.add(m); return m;
  }
  function torus(g, radius, tube, c, x, y, z, kind, arc) {
    var m = new T.Mesh(new T.TorusGeometry(radius, tube, 12, 32, arc || PI * 2), material(kind || 'rubber', c));
    m.rotation.x = PI / 2; m.position.set(x || 0, y || 0, z || 0); g.add(m); return m;
  }

  /* Static model details are consolidated by material. Animated wheels/propellers stay independent. */
  function mergeStatic(root) {
    var meshes = [], buckets = Object.create(null), identity = new T.Matrix4();
    function collect(node, parentMatrix) {
      if (node.userData && node.userData.keepDynamic) return;
      node.updateMatrix();
      var local = new T.Matrix4().multiplyMatrices(parentMatrix, node.matrix);
      if (node.isMesh) {
        meshes.push(node);
        var mat = node.material, key = mat.uuid || String(mat.id || mat.name || 'mat');
        var b = buckets[key] || (buckets[key] = { material: mat, positions: [], normals: [], uvs: [] });
        var geo = node.geometry.clone();
        geo.applyMatrix4(local);
        if (geo.index) geo = geo.toNonIndexed();
        if (!geo.attributes.normal) geo.computeVertexNormals();
        var pa = geo.attributes.position, na = geo.attributes.normal, ua = geo.attributes.uv;
        for (var i = 0; i < pa.count; i++) {
          b.positions.push(pa.getX(i), pa.getY(i), pa.getZ(i));
          b.normals.push(na.getX(i), na.getY(i), na.getZ(i));
          if (ua) b.uvs.push(ua.getX(i), ua.getY(i));
          else b.uvs.push(pa.getX(i), pa.getY(i));
        }
        geo.dispose();
        return;
      }
      node.children.slice().forEach(function (child) { collect(child, local); });
    }
    root.children.slice().forEach(function (child) { collect(child, identity); });
    meshes.forEach(function (m) { if (m.parent) m.parent.remove(m); });
    Object.keys(buckets).forEach(function (key) {
      var b = buckets[key], geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(b.positions, 3));
      geo.setAttribute('normal', new T.Float32BufferAttribute(b.normals, 3));
      geo.setAttribute('uv', new T.Float32BufferAttribute(b.uvs, 2));
      geo.computeBoundingSphere();
      var m = new T.Mesh(geo, b.material);
      m.castShadow = true; m.receiveShadow = true; root.add(m);
    });
  }
  function animatedWheel(root, x, y, z, r, style, list) {
    var w = new T.Group();
    w.position.set(x, y, z); w.userData.keepDynamic = true; root.add(w);
    torus(w, r * .78, r * .22, 0x17191b, 0, 0, 0, 'rubber');
    torus(w, r * .60, r * .035, 0x34383b, 0, 0, 0, 'rubber');
    cylinder(w, r * .55, r * .55, .16, style === 'modern' ? 0x9da7ad : 0x6d6960, 0, 0, 0, 'y', 'metal', 32);
    cylinder(w, r * .22, r * .22, .19, 0x252a2d, 0, 0, 0, 'y', 'chrome', 24);
    var spokes = style === 'spoked' ? 10 : 8, i, a;
    for (i = 0; i < spokes; i++) {
      a = i * PI * 2 / spokes;
      rod(w, [Math.cos(a) * r * .16, .095, Math.sin(a) * r * .16], [Math.cos(a) * r * .51, .095, Math.sin(a) * r * .51], style === 'spoked' ? .022 : .014, style === 'modern' ? 0x9da7ad : 0x99958c, 'chrome');
    }
    for (i = 0; i < 8; i++) {
      a = i * PI / 4;
      sphere(w, .018, .018, .018, 0xc3c5c6, Math.cos(a) * r * .37, .105, Math.sin(a) * r * .37, 'chrome');
    }
    if (r > .22) {
      var treadMat = material('rubber', 0x242628);
      for (i = 0; i < 24; i++) {
        a = i * PI * 2 / 24;
        var tread = new T.Mesh(new T.BoxGeometry(r * .16, .065, .035), treadMat);
        tread.position.set(Math.cos(a) * r * .98, 0, Math.sin(a) * r * .98);
        tread.rotation.y = -a; w.add(tread);
      }
    }
    mergeStatic(w); return w;
  }
