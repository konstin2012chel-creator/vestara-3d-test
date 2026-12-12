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
  function car(color, era) {
    era = era || 4;
    var g = new T.Group(), wheels = [], paint = color || 0x4c5961;
    var historic = era === 2, military = era === 3, modern = era === 4;
    var length = historic ? 2.72 : military ? 2.9 : 2.55;
    var width = historic ? 1.22 : 1.30;
    var height = modern ? .47 : .53;
    /* Chassis, pressed-steel body, bonnet and fenders. */
    rounded(g, length, width, height, .22, paint, -.04, 0, .56, 'paint');
    rounded(g, .88, width * .94, .24, .12, military ? 0x58634c : paint, .78, 0, .78, 'paint');
    box(g, length - .28, .10, .12, 0x262a2c, 0, 0, .28, 'steel');
    box(g, .10, width + .16, .16, 0x33383a, 1.30, 0, .50, 'chrome');
    box(g, .10, width + .16, .16, 0x33383a, -1.34, 0, .50, 'chrome');
    /* Cabin, roof and individual glazed openings. */
    var cabX = historic ? -.18 : military ? -.12 : -.12;
    rounded(g, historic ? 1.20 : 1.22, width * .86, historic ? .66 : .62, .18, paint, cabX, 0, 1.03, 'paint');
    rounded(g, historic ? 1.25 : 1.30, width * .92, .075, .12, historic ? 0x34383a : paint, cabX, 0, 1.38, 'paint');
    box(g, .045, width * .70, .31, 0x49606e, .46, 0, 1.09, 'glass', 0, 0, -.16);
    box(g, .045, width * .70, .29, 0x49606e, -.77, 0, 1.08, 'glass', 0, 0, .12);
    [-.43, .14].forEach(function (x) {
      [-1, 1].forEach(function (s) {
        box(g, .49, .028, .27, 0x456071, x, s * (width * .437), 1.09, 'glass');
        box(g, .028, .045, .32, 0x303638, x - .24, s * (width * .45), 1.08, 'rubber');
        box(g, .028, .045, .32, 0x303638, x + .24, s * (width * .45), 1.08, 'rubber');
      });
    });
    /* A visible cabin: seats, headrests, dashboard and steering wheel. */
    box(g, 1.05, .92, .055, 0x24282b, -.13, 0, .83, 'interior');
    [-.43, .28].forEach(function (x) {
      [-.31, .31].forEach(function (y) {
        rounded(g, .34, .34, .34, .08, 0x34383b, x, y, .97, 'fabric');
        rounded(g, .12, .32, .20, .04, 0x292d30, x - .11, y, 1.20, 'fabric');
      });
    });
    box(g, .10, .94, .13, 0x24282b, .52, 0, .91, 'interior');
    torus(g, .105, .018, 0x171a1c, .45, -.25, 1.05, 'chrome');
    rod(g, [.45, -.25, 1.05], [.45, -.25, .91], .017, 0x292d30, 'steel');
    /* Door seams, handles, side mirrors and brightwork. */
    [-.46, .38].forEach(function (x) {
      [-1, 1].forEach(function (s) {
        rod(g, [x, s * .655, .57], [x, s * .655, .91], .009, 0x24282b, 'rubber');
        box(g, .13, .025, .018, 0xd1d4d4, x + .12, s * .666, .85, 'chrome');
      });
    });
    [-1, 1].forEach(function (s) {
      rod(g, [.38, s * .63, 1.12], [.52, s * .79, 1.27], .018, 0x343a3d, 'steel');
      sphere(g, .095, .045, .065, 0x425968, .53, s * .79, 1.28, 'glass');
    });
    /* Period-correct front face and lamps. */
    if (historic) {
      for (var sl = 0; sl < 8; sl++) box(g, .018, .035, .28, 0x85817a, 1.305, -.19 + sl * .055, .65, 'chrome');
      cylinder(g, .16, .16, .09, 0x8c8b82, 1.33, -.43, .72, 'x', 'chrome', 32);
      cylinder(g, .16, .16, .09, 0x8c8b82, 1.33, .43, .72, 'x', 'chrome', 32);
      [-.45, .45].forEach(function (y) {
        sphere(g, .075, .12, .11, 0xe9d9a9, 1.37, y, .77, 'lamp');
        rod(g, [1.15, y, .54], [1.32, y, .60], .018, 0x303438, 'steel');
      });
      box(g, .12, 1.18, .24, 0x292d30, -1.35, 0, .62, 'steel');
    } else {
      box(g, .025, .54, .23, military ? 0x30372e : 0x252a2d, 1.305, 0, .67, 'rubber');
      for (var grille = 0; grille < 9; grille++) box(g, .026, .018, .18, 0x92999d, 1.325, -.22 + grille * .055, .68, 'chrome');
      [-.47, .47].forEach(function (y) {
        sphere(g, .045, .12, .085, 0xf1dfae, 1.32, y, .76, 'lamp');
        sphere(g, .035, .09, .055, 0xb52f27, -1.35, y, .72, 'lamp');
      });
    }
    /* Underside exhaust, fuel cap, wheel arches and four independently rotating wheels. */
    cylinder(g, .035, .035, .55, 0x4d5355, -.90, .51, .34, 'x', 'steel', 12);
    sphere(g, .045, .035, .025, 0xaaa18d, -.78, .54, .81, 'chrome');
