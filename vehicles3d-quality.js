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
    var wx = historic ? .83 : .87, wz = .40, wr = military ? .31 : .30;
    [-1, 1].forEach(function (s) {
      torus(g, wr * 1.02, .055, paint, wx, s * .655, wz, 'paint', PI);
      torus(g, wr * 1.02, .055, paint, -wx, s * .655, wz, 'paint', PI);
      wheels.push(animatedWheel(g, wx, s * .61, wz, wr, historic ? 'spoked' : modern ? 'modern' : 'classic', wheels));
      wheels.push(animatedWheel(g, -wx, s * .61, wz, wr, historic ? 'spoked' : modern ? 'modern' : 'classic', wheels));
    });
    g.userData.wh = wheels;
    g.userData.era = era;
    g.userData.kind = historic ? '1930s-saloon' : military ? '1945-utility-car' : 'modern-road-car';
    g.userData.quality = 'high-detail-procedural';
    mergeStatic(g);
    return g;
  }

  function addRoof(g, len, width, rise, x, z, color, kind) {
    var geo = new T.CylinderGeometry(1, 1, len, 32, 1, true, 0, PI);
    var m = new T.Mesh(geo, material(kind || 'paint', color));
    m.scale.set(width / 2, 1, rise);
    m.rotation.z = -PI / 2; m.position.set(x, 0, z); g.add(m);
    return m;
  }
  function coach(g, x, era, color, freight) {
    var unit = new T.Group(); unit.position.x = x; g.add(unit);
    var base = freight ? 0x4d5548 : era === 1 ? 0x76513a : era === 2 ? 0x3f4b52 : 0x545b5e;
    rounded(unit, freight ? 7.0 : 6.4, 2.12, freight ? .84 : 1.22, .22, freight ? base : color || base, 0, 0, 1.15, 'paint');
    box(unit, 6.0, 2.2, .15, 0x272b2e, 0, 0, .54, 'steel');
    if (freight) {
      box(unit, 6.1, .10, .78, base, 0, .98, 1.65, 'paint');
      box(unit, 6.1, .10, .78, base, 0, -.98, 1.65, 'paint');
      for (var n = 0; n < 6; n++) {
        var bx0 = -2.35 + n * .94, crate = n % 2 ? 0x75634a : 0x635844;
        rounded(unit, .78, .72, .62, .06, crate, bx0, 0, 1.90, 'wood');
        box(unit, .78, .025, .035, 0x342f28, bx0, -.37, 1.90, 'wood');
        box(unit, .78, .025, .035, 0x342f28, bx0, .37, 1.90, 'wood');
        box(unit, .025, .74, .035, 0x342f28, bx0, 0, 2.12, 'wood');
      }
    } else {
      addRoof(unit, 6.55, 2.16, .40, 0, 0, era === 1 ? 0x242321 : 0x303438, 'paint');
      [-1, 1].forEach(function (s) {
        for (var i = 0; i < 7; i++) {
          var xx = -2.65 + i * .88;
          box(unit, .58, .035, .42, era === 1 ? 0x283c48 : 0x283b49, xx, s * 1.075, 1.44, 'glass');
          box(unit, .035, .045, .48, era === 1 ? 0x9b8b73 : 0x7d858a, xx - .31, s * 1.10, 1.44, 'chrome');
          box(unit, .035, .045, .48, era === 1 ? 0x9b8b73 : 0x7d858a, xx + .31, s * 1.10, 1.44, 'chrome');
        }
        box(unit, .88, .04, .72, 0x373c40, -2.7, s * 1.07, 1.1, 'paint');
        box(unit, .88, .04, .72, 0x373c40, 2.7, s * 1.07, 1.1, 'paint');
      });
      for (var seat = 0; seat < 4; seat++) {
        box(unit, .52, .48, .48, 0x4c4942, -2.2 + seat * 1.35, 0, 1.12, 'fabric');
      }
    }
    /* Bogies, axles, wheel pairs, coupler and steps. */
    var wh = [];
    [-2.25, 2.25].forEach(function (ax) {
      box(unit, 1.15, 1.45, .18, 0x292d30, ax, 0, .47, 'steel');
      [-1, 1].forEach(function (s) {
        for (var k = 0; k < 2; k++) wh.push(animatedWheel(unit, ax + (k ? .32 : -.32), s * .93, .38, .32, 'rail', wh));
      });
    });
    box(unit, .42, .16, .16, 0x292d30, 3.37, 0, .52, 'steel');
    box(unit, .42, .16, .16, 0x292d30, -3.37, 0, .52, 'steel');
    box(unit, .42, .82, .18, 0x34383a, 0, 0, .43, 'steel');
    unit.userData.kind = freight ? 'historical-freight-wagon' : 'historical-passenger-coach';
    unit.userData.wh = wh;
    Array.prototype.push.apply(g.userData.wh, wh);
    return unit;
  }
  function train(era, color, style) {
    era = era || 1;
    var g = new T.Group(), wheels = [];
    g.userData.wh = wheels; g.userData.era = era;
    if (era < 4) {
      var streamlined = era === 2 && style === 'streamliner';
      g.userData.kind = streamlined ? '1930s-diesel-streamliner' : 'steam-train';
      var paint = era === 1 ? 0x202326 : era === 2 ? 0x293238 : 0x282e31;
      if (streamlined) {
        /* 1930s streamlined diesel train: a rounded power car, not a steam locomotive. */
        var diesel = new T.Group(); g.add(diesel);
        rounded(diesel, 8.6, 2.10, 1.28, .52, 0x334047, .10, 0, 1.28, 'paint');
        sphere(diesel, .83, 1.02, .66, 0x334047, 4.12, 0, 1.28, 'paint');
        box(diesel, .15, 2.06, .16, 0x20272a, 4.66, 0, .86, 'steel');
        sphere(diesel, .16, .16, .12, 0xf6e8c2, 4.52, -.65, 1.05, 'lamp');
        sphere(diesel, .16, .16, .12, 0xf6e8c2, 4.52, .65, 1.05, 'lamp');
        /* Panoramic driver glazing and passenger windows. */
        box(diesel, .06, 1.44, .54, 0x1b3444, 3.55, 0, 1.62, 'glass');
        for (var ds = -1; ds <= 1; ds += 2) {
          for (var dw = 0; dw < 6; dw++) {
            var dx = -2.55 + dw * .88;
            box(diesel, .58, .04, .42, 0x233d4b, dx, ds * 1.08, 1.53, 'glass');
            box(diesel, .035, .05, .49, 0x9ca3a5, dx - .31, ds * 1.11, 1.53, 'chrome');
            box(diesel, .035, .05, .49, 0x9ca3a5, dx + .31, ds * 1.11, 1.53, 'chrome');
          }
          box(diesel, 6.7, .05, .17, 0xb4b7b7, -.1, ds * 1.09, .88, 'chrome');
        }
        /* Engine casing, exhaust, underframe and two two-axle bogies. */
        rounded(diesel, 5.6, 1.65, .38, .12, 0x252b2e, -.1, 0, .55, 'steel');
        cylinder(diesel, .11, .11, .9, 0x24292c, -2.4, .58, 1.88, 'z', 'steel', 20);
        for (var bogie = -1; bogie <= 1; bogie += 2) {
          box(diesel, 1.48, 1.55, .20, 0x292f33, bogie * 2.65, 0, .52, 'steel');
          for (var side = -1; side <= 1; side += 2) {
            for (var axle = 0; axle < 2; axle++) {
              wheels.push(animatedWheel(diesel, bogie * 2.65 + (axle ? .38 : -.38), side * .97, .35, .31, 'rail', wheels));
            }
          }
        }
        coach(g, -7.1, 2, color, false);
        coach(g, -14.2, 2, color, false);
      } else {
        g.userData.kind = 'steam-train';
        var loco = new T.Group(); g.add(loco);
      rounded(loco, 4.65, 2.02, .72, .22, paint, -.10, 0, .62, 'paint');
      /* Boiler and smoke box, correctly aligned along the locomotive's length. */
      cylinder(loco, .56, .56, 3.55, era === 1 ? 0x202326 : paint, .68, 0, 1.54, 'x', 'steel', 48);
      cylinder(loco, .59, .54, .16, 0x141719, 2.48, 0, 1.54, 'x', 'steel', 48);
      cylinder(loco, .18, .15, .78, 0x16191b, 1.82, 0, 2.28, 'z', 'steel', 32);
      cylinder(loco, .23, .19, .12, 0x55595a, 1.82, 0, 2.72, 'z', 'chrome', 32);
      /* Steam domes, sand box, handrails and external pipes. */
      cylinder(loco, .25, .28, .38, 0x24282a, .32, 0, 2.10, 'z', 'steel', 28);
      cylinder(loco, .17, .18, .28, 0x252a2c, -.35, 0, 2.04, 'z', 'steel', 24);
      [-1, 1].forEach(function (s) {
        rod(loco, [-1.4, s * .99, 1.18], [1.65, s * .99, 1.18], .022, 0x9a9b97, 'chrome');
        rod(loco, [-1.35, s * .99, .66], [1.70, s * .99, .66], .035, 0x6e7477, 'steel');
        for (var riv = 0; riv < 17; riv++) sphere(loco, .024, .024, .024, 0x9b9c99, -1.0 + riv * .16, s * 1.015, 1.28, 'chrome');
      });
      /* Driver cab, roof, glazed windows, control desk, front lamps and cowcatcher. */
      rounded(loco, 1.5, 1.96, 1.52, .12, paint, -1.72, 0, 1.30, 'paint');
      box(loco, 1.62, 2.05, .12, 0x171a1c, -1.72, 0, 2.13, 'steel');
      [-1, 1].forEach(function (s) {
        box(loco, .72, .035, .72, 0x203746, -1.75, s * .995, 1.57, 'glass');
        box(loco, .035, .05, .82, 0x8a8b86, -2.13, s * 1.02, 1.57, 'chrome');
        box(loco, .035, .05, .82, 0x8a8b86, -1.37, s * 1.02, 1.57, 'chrome');
        rod(loco, [-2.28, s * 1.0, 2.19], [-1.16, s * 1.0, 2.19], .028, 0x8d8e8d, 'chrome');
      });
      box(loco, .22, 1.0, .12, 0x34383a, -2.50, 0, .70, 'steel');
      sphere(loco, .15, .15, .15, 0xffdf9a, 2.54, 0, 1.66, 'lamp');
      box(loco, .30, 1.95, .15, 0x24282a, 2.72, 0, .44, 'steel', 0, 0, -.20);
      /* Large spoked driving wheels, smaller leading/trailing wheels and valve gear. */
      [-1, 1].forEach(function (s) {
        [1.20, .02, -1.12].forEach(function (xx, idx) {
          wheels.push(animatedWheel(loco, xx, s * 1.04, .53, idx === 1 ? .48 : .43, 'spoked', wheels));
        });
        rod(loco, [-1.12, s * 1.08, .53], [1.20, s * 1.08, .53], .035, 0x96999a, 'chrome');
        rod(loco, [.02, s * 1.10, .53], [1.20, s * 1.10, .93], .022, 0x777b7e, 'steel');
      });
      /* Tender with coal load for steam variants. */
      var tender = new T.Group(); tender.position.x = -3.55; g.add(tender);
      rounded(tender, 2.25, 1.95, .95, .16, 0x272b2d, 0, 0, .75, 'paint');
      box(tender, 1.55, 1.35, .50, 0x181a1b, -.18, 0, 1.45, 'rubber');
      for (var coal = 0; coal < 9; coal++) sphere(tender, .24, .19, .18, coal % 2 ? 0x252728 : 0x343637, -.70 + (coal % 3) * .48, ((coal / 3) | 0) * .27 - .27, 1.73 + (coal % 2) * .08, 'steel');
      [-1, 1].forEach(function (s) {
        [-.72, .72].forEach(function (xx) { wheels.push(animatedWheel(tender, xx, s * .98, .46, .34, 'rail', wheels)); });
      });
      box(tender, .42, .16, .16, 0x303436, 1.18, 0, .56, 'steel');
      /* Historical passenger or wartime freight consists. */
      for (var car = 0; car < 3; car++) coach(g, -6.9 - car * 7.15, era, color, era === 3 && car === 2);
      }
    } else {
      g.userData.kind = 'modern-electric-train';
      for (var car2 = 0; car2 < 5; car2++) {
        var unit = new T.Group(); unit.position.x = -car2 * 8.45; g.add(unit);
        var lead = car2 === 0;
        var bodyColor = lead ? 0xe6e9eb : 0xdde1e3;
        rounded(unit, lead ? 8.7 : 8.0, 2.18, 1.28, .48, bodyColor, 0, 0, 1.42, 'paint');
        rounded(unit, lead ? 8.25 : 7.7, 2.08, .10, .16, 0x252b30, 0, 0, .78, 'steel');
        addRoof(unit, lead ? 8.25 : 7.75, 2.05, .36, 0, 0, 0xcbd1d4, 'paint');
        [-1, 1].forEach(function (s) {
          box(unit, lead ? 5.2 : 5.4, .04, .47, 0x183247, -.05, s * 1.105, 1.62, 'glass');
          for (var w = 0; w < 7; w++) box(unit, .032, .05, .51, 0x7f8e98, -2.60 + w * .84, s * 1.13, 1.62, 'chrome');
          box(unit, .85, .045, .74, 0xb7c0c5, lead ? 2.95 : -3.1, s * 1.12, 1.48, 'paint');
          box(unit, .68, .035, .92, 0x9faeb5, lead ? -3.0 : 3.1, s * 1.12, 1.45, 'paint');
          box(unit, .06, .06, .86, 0x424a50, lead ? -3.0 : 3.1, s * 1.16, 1.45, 'steel');
        });
        if (lead) {
          sphere(unit, .10, .18, .12, 0xfaf0d4, 4.34, -.62, 1.40, 'lamp');
          sphere(unit, .10, .18, .12, 0xfaf0d4, 4.34, .62, 1.40, 'lamp');
          box(unit, .075, 1.45, .10, 0x20272c, 4.33, 0, 1.02, 'rubber');
        }
        /* Underfloor bogies, suspension blocks, brake discs and wheel sets. */
        for (var bog = -1; bog <= 1; bog += 2) {
          box(unit, 1.45, 1.70, .22, 0x32383d, bog * 2.55, 0, .61, 'steel');
          [-1, 1].forEach(function (s) {
            for (var ax = 0; ax < 2; ax++) wheels.push(animatedWheel(unit, bog * 2.55 + (ax ? .43 : -.43), s * .98, .37, .31, 'modern', wheels));
          });
        }
        /* Roof equipment and pantograph. */
        if (car2 === 1 || car2 === 3) {
          box(unit, 1.12, .65, .15, 0x454d52, -.65, 0, 2.10, 'steel');
          rod(unit, [-1.1, 0, 2.18], [-.65, 0, 2.78], .035, 0x9ba5a9, 'chrome');
          rod(unit, [-.65, 0, 2.78], [-.2, 0, 2.18], .035, 0x9ba5a9, 'chrome');
          rod(unit, [-1.14, 0, 2.80], [-.16, 0, 2.80], .028, 0x9ba5a9, 'chrome');
        }
        unit.userData.kind = 'modern-electric-railcar';
      }
    }
    g.userData.wh = wheels;
    g.userData.quality = 'high-detail-procedural';
    mergeStatic(g);
    return g;
  }

  function wingGeometry(span, rootChord, tipChord, thickness, sweep) {
    var spanSteps = 18, chordSteps = 14, positions = [], uvs = [], indices = [];
    for (var side = 0; side < 2; side++) {
      var offset = positions.length / 3;
      for (var j = 0; j <= spanSteps; j++) {
        var fy = j / spanSteps, y = (fy - .5) * span, t = Math.abs(fy - .5) * 2;
        var chord = rootChord + (tipChord - rootChord) * t;
        var lead = sweep * t;
        for (var i = 0; i <= chordSteps; i++) {
          var fx = i / chordSteps;
          var yt = 5 * .12 * chord * (0.2969 * Math.sqrt(Math.max(fx, .0001)) - .1260 * fx - .3516 * fx * fx + .2843 * fx * fx * fx - .1015 * fx * fx * fx * fx);
          var z = (side === 0 ? 1 : -1) * Math.max(.004, yt * thickness / .12);
          positions.push(lead + (fx - .25) * chord, y, z);
          uvs.push(fx, fy);
        }
      }
      for (var y0 = 0; y0 < spanSteps; y0++) for (var x0 = 0; x0 < chordSteps; x0++) {
        var a = offset + y0 * (chordSteps + 1) + x0, b = a + chordSteps + 1;
        if (side === 0) indices.push(a, a + 1, b, b, a + 1, b + 1);
        else indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    /* Close the airfoil at its tip and root with narrow end faces. */
    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices); geo.computeVertexNormals();
    return geo;
  }
  function wing(g, span, rootChord, tipChord, thick, sweep, x, z, color) {
    var geo = wingGeometry(span, rootChord, tipChord, thick, sweep);
    var m = new T.Mesh(geo, material('paint', color)); m.position.set(x || 0, 0, z || 0); g.add(m); return m;
  }
  function propeller(g, x, z, radius) {
    var p = new T.Group(); p.position.set(x, 0, z); p.userData.keepDynamic = true; g.add(p);
    cylinder(p, .13, .13, .22, 0x33383b, 0, 0, 0, 'x', 'steel', 24);
    for (var i = 0; i < 2; i++) {
      var blade = box(p, .10, .16, radius * 1.85, 0x25292b, 0, 0, 0, 'steel');
      blade.rotation.x = i * PI / 2;
    }
    sphere(p, .16, .16, .16, 0x73797b, .12, 0, 0, 'chrome');
    return p;
  }
  function plane(era, kind, color) {
    era = era || 4; kind = kind || 'f';
    var g = new T.Group(), c = color || 0x68765b, pr = null;
    g.userData.era = era; g.userData.kind = kind; g.userData.quality = 'high-detail-procedural';
    if (era === 1) {
      /* 1914 canvas-and-wood biplane: two airfoil wings, interplane struts and wire bracing. */
      var linen = 0xb8a47a, wood = 0x604a31;
      cylinder(g, .28, .38, 6.0, c, -.05, 0, .72, 'x', 'paint', 40);
      sphere(g, .29, .29, .29, 0x272b2d, 2.70, 0, .72, 'steel');
      wing(g, 11.8, 1.75, 1.60, .20, .02, .12, .35, linen);
      wing(g, 11.6, 1.72, 1.56, .20, .12, -.18, 1.48, linen);
      wing(g, 2.8, .68, .48, .11, .0, -2.55, .72, c);
      wing(g, 2.65, .66, .45, .10, .1, -2.70, 1.03, c);
      for (var side = -1; side <= 1; side += 2) {
        [-4.3, 4.3].forEach(function (yy) {
          rod(g, [-.40, side * yy, .48], [.20, side * yy, 1.45], .035, wood, 'wood');
          rod(g, [.75, side * yy, .48], [-.40, side * yy, 1.45], .035, wood, 'wood');
          rod(g, [-.65, side * yy, .45], [.15, side * yy, 1.45], .012, 0x5c5143, 'steel');
        });
        for (var rib = 0; rib < 9; rib++) {
          var yy2 = -5.2 + rib * 1.3;
          rod(g, [-.68, yy2, .45], [.68, yy2, .45], .010, 0x917d59, 'wood');
          rod(g, [-.68, yy2, 1.55], [.68, yy2, 1.55], .010, 0x917d59, 'wood');
        }
        rod(g, [-2.45, side * .25, .43], [-2.45, side * .25, .08], .035, 0x25292b, 'rubber');
        cylinder(g, .16, .16, .12, 0x1c2022, -2.45, side * .28, .09, 'y', 'rubber', 24);
      }
      cylinder(g, .11, .11, .10, 0x202426, -2.80, 0, .13, 'y', 'rubber', 20);
      /* Open cockpit rim, pilot seat, instrument coaming and landing gear. */
      torus(g, .28, .035, 0x40382e, -.52, 0, 1.01, 'wood');
      box(g, .38, .38, .16, 0x292725, -.53, 0, .90, 'interior');
      box(g, .035, .47, .24, 0x25292c, .04, 0, .92, 'steel');
      cylinder(g, .055, .055, .72, 0x25292b, -.12, 0, .36, 'y', 'steel', 16);
      [-1, 1].forEach(function (s) {
        cylinder(g, .18, .18, .09, 0x272b2d, -2.15, s * .28, .09, 'y', 'rubber', 20);
        rod(g, [-2.15, s * .28, .13], [-1.25, s * .28, .42], .025, 0x383c3e, 'steel');
      });
      pr = propeller(g, 3.06, .72, 1.03);
      g.userData.wingspan = 11.8;
    } else if (era < 4) {
      var bomber = kind === 'b', span = bomber ? 15.0 : 11.8, fuselage = bomber ? 9.6 : 8.1;
      cylinder(g, .34, .43, fuselage, c, 0, 0, .78, 'x', 'paint', 48);
      sphere(g, .35, .35, .35, c, fuselage / 2, 0, .78, 'paint');
      sphere(g, .28, .28, .28, c, -fuselage / 2, 0, .78, 'paint');
      wing(g, span, bomber ? 2.25 : 1.85, bomber ? 1.15 : 1.25, .30, bomber ? .65 : .42, -.20, .58, c);
      wing(g, 3.0, .92, .58, .16, .0, -3.55, .88, c);
      wing(g, 2.0, .86, .55, .14, .12, -3.78, 1.18, c);
      /* Framed canopy with curved roof and cockpit interior. */
      sphere(g, .55, .34, .38, 0x38596b, -.55, 0, 1.03, 'glass');
      box(g, .04, .58, .40, 0x343b40, -.92, 0, 1.02, 'steel');
      box(g, .04, .58, .40, 0x343b40, -.14, 0, 1.02, 'steel');
      box(g, .16, .44, .12, 0x24282a, -.56, 0, .82, 'interior');
      for (var s2 = -1; s2 <= 1; s2 += 2) {
        rod(g, [-2.65, s2 * .25, .54], [-2.65, s2 * .25, .12], .038, 0x292d2f, 'rubber');
        rod(g, [-2.65, s2 * .25, .12], [-1.75, s2 * .25, .12], .028, 0x34383b, 'steel');
        rod(g, [-.25, s2 * 1.15, .58], [-.25, s2 * 1.15, .20], .025, 0x4b5051, 'steel');
        cylinder(g, .16, .16, .12, 0x1c2022, -2.65, s2 * .25, .11, 'y', 'rubber', 24);
      }
      cylinder(g, .10, .10, .10, 0x202426, -3.60, 0, .15, 'y', 'rubber', 20);
      if (bomber) {
        [-4.5, 4.5].forEach(function (yy) {
          cylinder(g, .36, .34, 1.40, 0x343a3e, .10, yy, .47, 'x', 'steel', 32);
          sphere(g, .30, .30, .30, 0x252b2e, .1, yy, .47, 'rubber');
          propeller(g, .85, .47, .62);
        });
      }
      pr = propeller(g, fuselage / 2 + .12, .78, .95);
      g.userData.wingspan = span;
    } else {
      var transport = kind === 'c', jetLength = transport ? 14.5 : 10.2, jetSpan = transport ? 9.3 : 7.0;
      cylinder(g, transport ? .55 : .39, transport ? .66 : .48, jetLength, transport ? 0xdde1e3 : c, 0, 0, .92, 'x', 'paint', 48);
      sphere(g, .52, .52, .52, transport ? 0xe8ebed : c, jetLength / 2, 0, .92, 'paint');
      wing(g, jetSpan, transport ? 3.0 : 2.8, transport ? 1.0 : .72, .28, transport ? 1.2 : 1.7, -.15, .82, transport ? 0xdde1e3 : c);
      wing(g, 3.4, 1.1, .54, .18, .45, -jetLength / 2 + .8, 1.02, c);
      /* Cockpit canopy, frames, intake lips and engine nozzles. */
      sphere(g, transport ? .60 : .68, transport ? .36 : .40, .40, 0x29495d, transport ? 1.2 : -.62, 0, 1.19, 'glass');
      for (var frame = 0; frame < 3; frame++) {
        rod(g, [transport ? .75 : -.98 + frame * .30, -.28, 1.20], [transport ? .75 : -.98 + frame * .30, .28, 1.20], .018, 0x9aa5aa, 'chrome');
      }
      if (!transport) {
        [-1, 1].forEach(function (s3) {
          cylinder(g, .31, .39, 1.25, 0x343b40, -.25, s3 * 1.35, .58, 'x', 'steel', 32);
          cylinder(g, .27, .27, .18, 0x171b1e, .40, s3 * 1.35, .58, 'x', 'rubber', 32);
          sphere(g, .065, .065, .065, 0xf3f0d7, 3.3, s3 * 2.4, .72, 'lamp');
        });
      } else {
        [-1, 1].forEach(function (s4) {
          cylinder(g, .43, .48, 1.85, 0x596168, -.45, s4 * 2.6, .48, 'x', 'steel', 36);
          cylinder(g, .36, .36, .20, 0x1b2024, .52, s4 * 2.6, .48, 'x', 'rubber', 36);
        });
      }
      [-1, 1].forEach(function (s5) {
        rod(g, [1.25, s5 * 1.4, .62], [1.25, s5 * 1.4, .12], .035, 0x2a3034, 'steel');
        rod(g, [1.25, s5 * 1.4, .12], [2.05, s5 * 1.4, .12], .026, 0x2a3034, 'steel');
        cylinder(g, .18, .18, .14, 0x1c2022, 1.25, s5 * 1.4, .12, 'y', 'rubber', 24);
        sphere(g, .07, .06, .055, s5 > 0 ? 0xff3333 : 0x39a9ff, .2, s5 * (jetSpan * .48), .83, 'lamp');
      });
      /* Vertical tail and horizontal stabilizers. */
      var fin = wingGeometry(2.2, 1.65, .55, .19, .65);
      var fm = new T.Mesh(fin, material('paint', c)); fm.rotation.x = PI / 2; fm.position.set(-jetLength * .32, 0, .95); g.add(fm);
      g.userData.wingspan = jetSpan;
    }
    g.userData.pr = pr;
    mergeStatic(g);
    return g;
  }

  /* Keep the established entry points and add the era argument as an optional extension. */
  V.car = car;
  V.train = train;
  V.plane = plane;
  V.qualityInfo = function () {
    return { level: 'high-detail-procedural', rendererTarget: 'Three.js r149', materials: 'MeshStandardMaterial where available', externalAssetsRequired: false };
  };
})();
    } else {
      var transport = kind === 'c', jetLength = transport ? 14.5 : 10.2, jetSpan = transport ? 9.3 : 7.0;
      cylinder(g, transport ? .55 : .39, transport ? .66 : .48, jetLength, transport ? 0xdde1e3 : c, 0, 0, .92, 'x', 'paint', 48);
      sphere(g, .52, .52, .52, transport ? 0xe8ebed : c, jetLength / 2, 0, .92, 'paint');
      wing(g, jetSpan, transport ? 3.0 : 2.8, transport ? 1.0 : .72, .28, transport ? 1.2 : 1.7, -.15, .82, transport ? 0xdde1e3 : c);
      wing(g, 3.4, 1.1, .54, .18, .45, -jetLength / 2 + .8, 1.02, c);
      /* Cockpit canopy, frames, intake lips and engine nozzles. */
      sphere(g, transport ? .60 : .68, transport ? .36 : .40, .40, 0x29495d, transport ? 1.2 : -.62, 0, 1.19, 'glass');
      for (var frame = 0; frame < 3; frame++) {
        rod(g, [transport ? .75 : -.98 + frame * .30, -.28, 1.20], [transport ? .75 : -.98 + frame * .30, .28, 1.20], .018, 0x9aa5aa, 'chrome');
      }
      if (!transport) {
        [-1, 1].forEach(function (s3) {
          cylinder(g, .31, .39, 1.25, 0x343b40, -.25, s3 * 1.35, .58, 'x', 'steel', 32);
          cylinder(g, .27, .27, .18, 0x171b1e, .40, s3 * 1.35, .58, 'x', 'rubber', 32);
          sphere(g, .065, .065, .065, 0xf3f0d7, 3.3, s3 * 2.4, .72, 'lamp');
        });
      } else {
        [-1, 1].forEach(function (s4) {
          cylinder(g, .43, .48, 1.85, 0x596168, -.45, s4 * 2.6, .48, 'x', 'steel', 36);
          cylinder(g, .36, .36, .20, 0x1b2024, .52, s4 * 2.6, .48, 'x', 'rubber', 36);
        });
      }
      [-1, 1].forEach(function (s5) {
        rod(g, [1.25, s5 * 1.4, .62], [1.25, s5 * 1.4, .12], .035, 0x2a3034, 'steel');
        rod(g, [1.25, s5 * 1.4, .12], [2.05, s5 * 1.4, .12], .026, 0x2a3034, 'steel');
        cylinder(g, .18, .18, .14, 0x1c2022, 1.25, s5 * 1.4, .12, 'y', 'rubber', 24);
        sphere(g, .07, .06, .055, s5 > 0 ? 0xff3333 : 0x39a9ff, .2, s5 * (jetSpan * .48), .83, 'lamp');
      });
      /* Vertical tail and horizontal stabilizers. */
      var fin = wingGeometry(2.2, 1.65, .55, .19, .65);
      var fm = new T.Mesh(fin, material('paint', c)); fm.rotation.x = PI / 2; fm.position.set(-jetLength * .32, 0, .95); g.add(fm);
      g.userData.wingspan = jetSpan;
    }
    g.userData.pr = pr;
    mergeStatic(g);
    return g;
  }

  /* Keep the established entry points and add the era argument as an optional extension. */
  V.car = car;
  V.train = train;
  V.plane = plane;
  V.qualityInfo = function () {
    return { level: 'high-detail-procedural', rendererTarget: 'Three.js r149', materials: 'MeshStandardMaterial where available', externalAssetsRequired: false };
  };
})();
