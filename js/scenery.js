// Scenery added on top of Google's 3D tiles, so the community looks finished:
// - the lagoon (Google's model still shows the empty basin) as turquoise water,
// - green landscaping over the biggest construction sites.
// Outlines are in data/scenery.json (traced from a straight-down view of the tiles; water area ~6.7 ha,
// matching the real 7 ha lagoon). Everything is drawn as classification (draped exactly on the tiles),
// plus one flat animated water surface for ripples and sun glints.
(function () {
  // Cesium 1.120 has no built-in noise, so a small value noise lives here
  const GRASS = `
    float tagHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float tagNoise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(tagHash(i), tagHash(i + vec2(1.0, 0.0)), f.x),
                 mix(tagHash(i + vec2(0.0, 1.0)), tagHash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    czm_material czm_getMaterial(czm_materialInput m) {
      czm_material mat = czm_getDefaultMaterial(m);
      vec2 p = m.st * scale;
      float n = tagNoise(p) * 0.5 + tagNoise(p * 4.0) * 0.3 + tagNoise(p * 17.0) * 0.2;
      vec3 lawn = mix(vec3(0.27, 0.40, 0.16), vec3(0.40, 0.53, 0.24), n);
      float trees = smoothstep(0.62, 0.74, tagNoise(p * 1.6 + 7.0) * 0.7 + tagNoise(p * 7.0) * 0.3);
      mat.diffuse = mix(lawn, vec3(0.10, 0.20, 0.08) + 0.06 * n, trees);
      mat.alpha = 1.0;
      return mat;
    }`;

  function ring(coords) { return Cesium.Cartesian3.fromDegreesArray(coords.flat()); }
  function hierarchy(outer, holes) {
    return new Cesium.PolygonHierarchy(ring(outer), (holes || []).map(h => new Cesium.PolygonHierarchy(ring(h))));
  }
  function drape(polys, color) {
    return new Cesium.GroundPrimitive({
      geometryInstances: polys.map(p => new Cesium.GeometryInstance({
        geometry: new Cesium.PolygonGeometry({ polygonHierarchy: p }),
        attributes: { color: Cesium.ColorGeometryInstanceAttribute.fromColor(color) }
      })),
      appearance: new Cesium.PerInstanceColorAppearance({ flat: true, translucent: color.alpha < 1 }),
      classificationType: Cesium.ClassificationType.CESIUM_3D_TILE,
      asynchronous: true
    });
  }

  function flat(coords, level, material) {
    return new Cesium.Primitive({
      geometryInstances: new Cesium.GeometryInstance({ geometry: new Cesium.PolygonGeometry({
        polygonHierarchy: hierarchy(coords), height: level, vertexFormat: Cesium.MaterialAppearance.MaterialSupport.TEXTURED.vertexFormat }) }),
      appearance: new Cesium.MaterialAppearance({ materialSupport: Cesium.MaterialAppearance.MaterialSupport.TEXTURED, faceForward: true, material }),
      asynchronous: true
    });
  }
  function lawn(coords, level) {
    const xs = coords.map(c => c[0]), ys = coords.map(c => c[1]);
    const metres = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * 105000;
    return flat(coords, level, new Cesium.Material({ fabric: { uniforms: { scale: metres / 14 }, source: GRASS } }));
  }
  // shrink a ring towards its centre, leaving a band of `metres` (approx) for the beach
  function inset(coords, metres) {
    const cx = coords.reduce((a, c) => a + c[0], 0) / coords.length, cy = coords.reduce((a, c) => a + c[1], 0) / coords.length;
    return coords.map(([x, y]) => {
      const dx = (x - cx) * 101000, dy = (y - cy) * 111000, d = Math.hypot(dx, dy) || 1, k = Math.max(0.3, (d - metres) / d);
      return [cx + (x - cx) * k, cy + (y - cy) * k];
    });
  }

  function add(viewer, data, opts) {
    opts = opts || {};
    const scene = viewer.scene, made = [];
    if (data.green && data.green.length) {
      // draped green follows every bump; a textured lawn with tree clumps sits on top where the ground is flat
      made.push(scene.primitives.add(drape(data.green.map(g => hierarchy(g)), Cesium.Color.fromCssColorString('#4a6a2c').withAlpha(0.92))));
      data.green.forEach((g, i) => { const level = (data.greenLevels || [])[i]; if (level != null) made.push(scene.primitives.add(lawn(g, level))); });

    }
    if (data.islands && data.islandLevels) {
      // island gardens: white sand beach ring, lawn inside
      made.push(scene.primitives.add(drape(data.islands.map(g => hierarchy(g)), Cesium.Color.fromCssColorString('#d8c8a4'))));
      data.islands.forEach((g, i) => {
        const level = (data.islandLevels || [])[i]; if (level == null) return;
        made.push(scene.primitives.add(flat(g, level, Cesium.Material.fromType('Color', { color: Cesium.Color.fromCssColorString('#d8c8a4') }))));
        made.push(scene.primitives.add(lawn(inset(g, 12), level + 0.3)));
      });
    }
    if (data.water) {
      const lake = hierarchy(data.water, data.islands);
      made.push(scene.primitives.add(drape([lake], Cesium.Color.fromCssColorString('#1b8796').withAlpha(0.95))));
      const surface = new Cesium.Primitive({
        geometryInstances: new Cesium.GeometryInstance({
          geometry: new Cesium.PolygonGeometry({ polygonHierarchy: lake, height: data.waterLevel != null ? data.waterLevel : 1.8, vertexFormat: Cesium.EllipsoidSurfaceAppearance.VERTEX_FORMAT })
        }),
        appearance: new Cesium.EllipsoidSurfaceAppearance({
          aboveGround: true,
          material: Cesium.Material.fromType('Water', {
            baseWaterColor: new Cesium.Color(0.12, 0.55, 0.62, 0.9),
            blendColor: new Cesium.Color(0.2, 0.7, 0.72, 1),
            normalMap: Cesium.buildModuleUrl('Assets/Textures/waterNormals.jpg'),
            frequency: 3000, animationSpeed: 0.006, amplitude: 4, specularIntensity: 0.7
          })
        }),
        asynchronous: true
      });
      made.push(scene.primitives.add(surface));
      // ripples move only when the scene is redrawn; keep a gentle frame rate while the tab is visible
      if (!opts.still) {
        const fps = opts.phone ? 10 : 20;
        setInterval(() => { if (!document.hidden) scene.requestRender(); }, 1000 / fps);
      }
    }
    return made;
  }

  window.Scenery = { add };
})();
