/* ============================================================================
 *  CEL STUDIO 3D — Reusable Full-Bleed Cel-Shaded Three.js World Engine
 *  Extracted from the 9.4/10 Synchronous Generator v2.0 3D Reel.
 *  100% Deterministic: ZERO Math.random(), ZERO Date.now(), ZERO rAF.
 *  Exposes window.CelStudio3D (and CommonJS module.exports for Node audits).
 * ============================================================================ */
(function (global) {
  "use strict";

  const DEFAULT_W = 1080;
  const DEFAULT_H = 1920;

  // --------------------------------------------------------------------------
  // 1. Deterministic Math, Easing & Hash Helpers
  // --------------------------------------------------------------------------
  function clamp01(v) {
    return v < 0 ? 0 : v > 1 ? 1 : v;
  }

  function lerp(a, b, u) {
    return a + (b - a) * clamp01(u);
  }

  function smoothstep(u) {
    const x = clamp01(u);
    return x * x * (3 - 2 * x);
  }

  function smootherstep(u) {
    const x = clamp01(u);
    return x * x * x * (x * (x * 6 - 15) + 10);
  }

  function easeOutBack(u) {
    const x = clamp01(u);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function hash01(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  }

  function smoothPulse(t, t0, t1, ramp) {
    const r = ramp || 0.35;
    return smoothstep((t - t0) / r) * (1 - smoothstep((t - t1) / r));
  }

  // Exact analytic integral of a raised-cosine dip for deterministic variable-speed rotation
  function dipIntegral(t, a, b) {
    if (t <= a) return 0;
    const len = b - a;
    if (t >= b) return 0.5 * len;
    const x = t - a;
    return 0.5 * x - (len / (4 * Math.PI)) * Math.sin((2 * Math.PI * x) / len);
  }

  // --------------------------------------------------------------------------
  // 2. Cel-Shading Gradient Map, Materials, Ink Outlines & Crease Lines
  // --------------------------------------------------------------------------
  let sharedGradMap = null;
  let sharedInkEdgeMat = null;
  let sharedInkHullMat = null;

  function createToonGradient() {
    // 3-band crisp cel ramp calibrated for ~1.0 total daylight rig (rich tones, zero whiteout!)
    const data = new Uint8Array([
      105, 105, 105, 255,
      175, 175, 175, 255,
      244, 244, 244, 255,
    ]);
    const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
  }

  function getSharedToonGradient() {
    if (!sharedGradMap) sharedGradMap = createToonGradient();
    return sharedGradMap;
  }

  function getInkEdgeMat(colorHex) {
    if (typeof colorHex === "number") {
      return new THREE.LineBasicMaterial({ color: colorHex });
    }
    if (!sharedInkEdgeMat) {
      sharedInkEdgeMat = new THREE.LineBasicMaterial({ color: 0x141b2d });
    }
    return sharedInkEdgeMat;
  }

  function getInkHullMat(colorHex) {
    if (typeof colorHex === "number") {
      return new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.BackSide });
    }
    if (!sharedInkHullMat) {
      sharedInkHullMat = new THREE.MeshBasicMaterial({ color: 0x141b2d, side: THREE.BackSide });
    }
    return sharedInkHullMat;
  }

  function makeToonMat(colorHex, opts) {
    const gradMap = (opts && opts.gradientMap) || getSharedToonGradient();
    return new THREE.MeshToonMaterial(
      Object.assign({ color: colorHex, gradientMap: gradMap }, opts || {})
    );
  }

  // Adds crisp inverted-hull dark silhouette outline to any Mesh (uniform thickness or scale factor)
  function addInkOutline(mesh, scaleOrThickness, colorHex) {
    const geo = mesh.geometry;
    const mat = getInkHullMat(colorHex);
    const hull = new THREE.Mesh(geo, mat);
    const val = typeof scaleOrThickness === "number" ? scaleOrThickness : 1.04;

    if (val > 0 && val < 0.9) {
      // Treat small numbers (e.g. 0.04..0.14) as world-unit border thickness around bounding box
      geo.computeBoundingBox();
      const bb = geo.boundingBox;
      const sx = Math.max(0.15, bb.max.x - bb.min.x);
      const sy = Math.max(0.15, bb.max.y - bb.min.y);
      const sz = Math.max(0.15, bb.max.z - bb.min.z);
      const cx = (bb.max.x + bb.min.x) * 0.5;
      const cy = (bb.max.y + bb.min.y) * 0.5;
      const cz = (bb.max.z + bb.min.z) * 0.5;
      const fx = (sx + val * 2) / sx;
      const fy = (sy + val * 2) / sy;
      const fz = (sz + val * 2) / sz;
      hull.scale.set(fx, fy, fz);
      hull.position.set(cx * (1 - fx), cy * (1 - fy), cz * (1 - fz));
    } else {
      hull.scale.setScalar(val);
    }
    mesh.add(hull);
    return hull;
  }

  // Adds sharp dark cel crease lines via EdgesGeometry
  function addCreaseLines(mesh, angleDeg, colorHex) {
    const thresh = typeof angleDeg === "number" ? angleDeg : 24;
    const eGeo = new THREE.EdgesGeometry(mesh.geometry, thresh);
    const lines = new THREE.LineSegments(eGeo, getInkEdgeMat(colorHex));
    mesh.add(lines);
    return lines;
  }

  // Convenience builder: creates Mesh, sets pos/rot/scale, adds EdgesGeometry + optional ink hull
  function addCel(parent, geo, mat, opts) {
    const o = opts || {};
    const mesh = new THREE.Mesh(geo, mat);
    if (o.pos) mesh.position.set(o.pos[0], o.pos[1], o.pos[2]);
    if (o.rot) mesh.rotation.set(o.rot[0], o.rot[1], o.rot[2]);
    if (o.scale !== undefined) {
      if (typeof o.scale === "number") mesh.scale.setScalar(o.scale);
      else mesh.scale.set(o.scale[0], o.scale[1], o.scale[2]);
    }
    if (o.edges !== false) {
      addCreaseLines(mesh, typeof o.edges === "number" ? o.edges : 24, o.edgeColor);
    }
    if (o.hull && o.hull > 0) {
      addInkOutline(mesh, o.hull, o.hullColor);
    }
    parent.add(mesh);
    return mesh;
  }

  // --------------------------------------------------------------------------
  // 3. Calibrated 1080x1920 Cel Renderer & Daylight Rig (~1.0 total sum)
  // --------------------------------------------------------------------------
  function createCelRenderer(canvas, opts) {
    const o = opts || {};
    const width = o.width || DEFAULT_W;
    const height = o.height || DEFAULT_H;

    const renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setClearColor(o.clearColor !== undefined ? o.clearColor : 0x52b2f8, 1);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(
      o.fogColor !== undefined ? o.fogColor : 0x9bd7ff,
      o.fogDensity !== undefined ? o.fogDensity : 0.00082
    );

    const camera = new THREE.PerspectiveCamera(
      o.fov || 56,
      width / height,
      o.near || 0.35,
      o.far || 580
    );
    camera.position.set(0, 8, 22);

    // Calibrated daylight lighting rig (~1.0 total so cel colors stay saturated with ZERO whiteout)
    const hemiLight = new THREE.HemisphereLight(0xd0ebff, 0x2d5e31, 0.38);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff4dc, 0.56);
    sunLight.position.set(55, 110, 75);
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x7ab8f5, 0.16);
    rimLight.position.set(-70, 48, -60);
    scene.add(rimLight);

    const gradMap = createToonGradient();
    const projVec = new THREE.Vector3();

    function projectToScreen(wx, wy, wz) {
      projVec.set(wx, wy, wz).project(camera);
      return {
        x: (projVec.x * 0.5 + 0.5) * width,
        y: (-projVec.y * 0.5 + 0.5) * height,
        visible: projVec.z < 1.0 && projVec.z > -1.0,
      };
    }

    return {
      width: width,
      height: height,
      renderer: renderer,
      scene: scene,
      camera: camera,
      gradMap: gradMap,
      lights: { hemi: hemiLight, sun: sunLight, rim: rimLight },
      makeToonMat: function (colorHex, extra) {
        return makeToonMat(colorHex, Object.assign({ gradientMap: gradMap }, extra || {}));
      },
      addCel: addCel,
      project: projectToScreen,
      projectToScreen: projectToScreen,
    };
  }

  // --------------------------------------------------------------------------
  // 4. Deterministic Procedural Canvas Textures & Dynamic 3D Screen Updater
  // --------------------------------------------------------------------------
  function makeCanvasTex(w, h, drawFn, repeatX, repeatY) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    if (repeatX || repeatY) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX || 1, repeatY || 1);
    }
    tex.needsUpdate = true;
    return tex;
  }

  function createSkyTexture() {
    return makeCanvasTex(32, 512, function (ctx, w, h) {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0.0, "#2A8CE2");
      g.addColorStop(0.28, "#52B2F8");
      g.addColorStop(0.47, "#9AD8FC");
      g.addColorStop(0.54, "#DDF2FF");
      g.addColorStop(0.62, "#A8DBA2");
      g.addColorStop(1.0, "#4BA349");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
  }

  function createPoleLetterTex(letter, bgHex, offsetXFrac, rotRad) {
    const fx = typeof offsetXFrac === "number" ? offsetXFrac : 0.5;
    const rot = typeof rotRad === "number" ? rotRad : 0;
    return makeCanvasTex(256, 256, function (ctx, w, h) {
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#151E30";
      ctx.lineWidth = 18;
      ctx.strokeRect(9, 9, w - 18, h - 18);
      ctx.save();
      ctx.translate(w * fx, h / 2);
      if (rot !== 0) ctx.rotate(rot);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 148px 'Segoe UI', Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.strokeStyle = "#151E30";
      ctx.lineWidth = 14;
      ctx.strokeText(letter, 0, 8);
      ctx.fillText(letter, 0, 8);
      ctx.restore();
    });
  }

  function createPlaqueTex(label, bgHex, txtHex) {
    return makeCanvasTex(256, 128, function (ctx, w, h) {
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#141B2D";
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, w - 14, h - 14);
      ctx.fillStyle = txtHex || "#141B2D";
      ctx.font = "900 72px 'Segoe UI', Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, w / 2, h / 2 + 4);
    });
  }

  function createIndustrialWallTex() {
    return makeCanvasTex(512, 512, function (ctx, w, h) {
      ctx.fillStyle = "#7D92AB";
      ctx.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) {
        ctx.fillStyle = "#6C829C";
        ctx.fillRect(x, 0, 10, h);
        ctx.fillStyle = "#8FA4BC";
        ctx.fillRect(x + 10, 0, 5, h);
      }
      ctx.fillStyle = "#5B6F87";
      ctx.fillRect(0, h * 0.72, w, h * 0.28);
      ctx.fillStyle = "#FFC42E";
      ctx.fillRect(0, h * 0.72 - 8, w, 10);
      ctx.fillStyle = "#1A2538";
      ctx.fillRect(0, h * 0.72 - 12, w, 4);
      ctx.fillRect(0, h * 0.72 + 2, w, 4);
      for (let i = 0; i < 4; i++) {
        const wx = 26 + i * 122;
        const wy = 44;
        const ww = 92;
        const wh = 104;
        ctx.fillStyle = "#1E2B40";
        ctx.fillRect(wx - 6, wy - 6, ww + 12, wh + 12);
        const wg = ctx.createLinearGradient(0, wy, 0, wy + wh);
        wg.addColorStop(0, "#8AD4FC");
        wg.addColorStop(1, "#D2F0FF");
        ctx.fillStyle = wg;
        ctx.fillRect(wx, wy, ww, wh);
        ctx.fillStyle = "#2A3A54";
        ctx.fillRect(wx + ww / 2 - 3, wy, 6, wh);
        ctx.fillRect(wx, wy + wh / 2 - 3, ww, 6);
      }
      ctx.fillStyle = "#485B73";
      ctx.fillRect(0, 182, w, 18);
      ctx.fillStyle = "#1B2538";
      ctx.fillRect(0, 180, w, 4);
      ctx.fillRect(0, 200, w, 4);
    });
  }

  function createCopperWindTex(baseHex, stripeHex) {
    return makeCanvasTex(
      128,
      128,
      function (ctx, w, h) {
        ctx.fillStyle = baseHex || "#F5B324";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = stripeHex || "#D4701C";
        for (let y = 0; y < h; y += 16) ctx.fillRect(0, y, w, 6);
        ctx.strokeStyle = "rgba(21,30,48,0.48)";
        ctx.lineWidth = 3;
        for (let y = 0; y < h; y += 16) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
      },
      2,
      3
    );
  }

  function createShaftStripeTex() {
    return makeCanvasTex(
      256,
      256,
      function (ctx, w, h) {
        ctx.fillStyle = "#CFDCEB";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#2B3A52";
        for (let i = -256; i < 512; i += 64) {
          ctx.beginPath();
          ctx.moveTo(i, 0);
          ctx.lineTo(i + 24, 0);
          ctx.lineTo(i + 152, h);
          ctx.lineTo(i + 128, h);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = "#FFC42E";
        for (let i = -256; i < 512; i += 128) {
          ctx.beginPath();
          ctx.moveTo(i + 24, 0);
          ctx.lineTo(i + 35, 0);
          ctx.lineTo(i + 163, h);
          ctx.lineTo(i + 152, h);
          ctx.closePath();
          ctx.fill();
        }
      },
      1,
      3
    );
  }

  function createWaterTex() {
    return makeCanvasTex(
      256,
      256,
      function (ctx, w, h) {
        ctx.fillStyle = "#1FA2D9";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#4AC6F5";
        for (let i = 0; i < 14; i++) {
          const x = (i * 53) % w;
          const y = (i * 29) % h;
          ctx.beginPath();
          ctx.roundRect(x, y, 64, 11, 5);
          ctx.fill();
        }
        ctx.fillStyle = "rgba(255,255,255,0.82)";
        for (let i = 0; i < 10; i++) {
          const x = (i * 71 + 16) % (w - 44);
          const y = (i * 41 + 8) % (h - 14);
          ctx.beginPath();
          ctx.roundRect(x, y, 46, 7, 4);
          ctx.fill();
        }
      },
      2,
      8
    );
  }

  function createWaterfallTex() {
    return makeCanvasTex(
      128,
      256,
      function (ctx, w, h) {
        ctx.fillStyle = "#3DBEEB";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#D4F6FF";
        for (let i = 0; i < 18; i++) {
          ctx.fillRect((i * 23) % (w - 14), (i * 37) % h, 12, 56);
        }
        ctx.fillStyle = "#FFFFFF";
        for (let i = 0; i < 12; i++) {
          ctx.fillRect((i * 31 + 7) % (w - 10), (i * 53 + 12) % h, 7, 76);
        }
      },
      3,
      2
    );
  }

  function createBuildingWindowTex(cols, rows, baseColor, winLitColor) {
    return makeCanvasTex(256, 512, function (ctx, w, h) {
      ctx.fillStyle = baseColor;
      ctx.fillRect(0, 0, w, h);
      const padX = 20;
      const padY = 24;
      const cellW = (w - padX * 2) / cols;
      const cellH = (h - padY * 2) / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = padX + c * cellW + 5;
          const y = padY + r * cellH + 6;
          const ww = cellW - 10;
          const wh = cellH - 12;
          ctx.fillStyle = "#172033";
          ctx.fillRect(x - 2, y - 2, ww + 4, wh + 4);
          ctx.fillStyle = winLitColor;
          ctx.fillRect(x, y, ww, wh);
        }
      }
    });
  }

  function createWindowEmissiveTex(cols, rows) {
    return makeCanvasTex(256, 512, function (ctx, w, h) {
      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, w, h);
      const padX = 20;
      const padY = 24;
      const cellW = (w - padX * 2) / cols;
      const cellH = (h - padY * 2) / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = padX + c * cellW + 5;
          const y = padY + r * cellH + 6;
          const ww = cellW - 10;
          const wh = cellH - 12;
          const k = hash01(r * 19 + c * 7 + cols);
          ctx.fillStyle = k > 0.16 ? "#FFD54F" : "#7B6124";
          ctx.fillRect(x, y, ww, wh);
        }
      }
    });
  }

  function createHazardFloorTex() {
    return makeCanvasTex(256, 256, function (ctx, w, h) {
      ctx.fillStyle = "#8C9DB2";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#FFC42E";
      ctx.lineWidth = 22;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.strokeStyle = "#1B2538";
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.strokeRect(25, 25, w - 50, h - 50);
    });
  }

  function createClapboardTex() {
    return makeCanvasTex(
      128,
      128,
      function (ctx, w, h) {
        ctx.fillStyle = "#F3BF38";
        ctx.fillRect(0, 0, w, h);
        ctx.fillStyle = "#DDA222";
        for (let y = 0; y < h; y += 22) ctx.fillRect(0, y + 17, w, 5);
      },
      2,
      2
    );
  }

  function createWoodFloorTex() {
    return makeCanvasTex(
      256,
      256,
      function (ctx, w, h) {
        ctx.fillStyle = "#B87A45";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "#7C4B24";
        ctx.lineWidth = 4;
        for (let y = 0; y < h; y += 32) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
      },
      2,
      2
    );
  }

  // Live deterministic 3D Screen / Gauge Canvas Texture Controller
  // Only redraws & uploads GPU texture when stateKey changes!
  function buildDynamicScreenTexture(w, h) {
    const cw = w || 256;
    const ch = h || 384;
    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");
    const texture = new THREE.CanvasTexture(canvas);
    texture.encoding = THREE.sRGBEncoding;
    let lastKey = "";

    function draw(stateKey, renderFn) {
      if (stateKey === lastKey) return false;
      lastKey = stateKey;
      renderFn(ctx, cw, ch);
      texture.needsUpdate = true;
      return true;
    }

    // Built-in 2-line telemetry cabinet face preset (mirrors our 9.4/10 AVR / DC panel)
    function drawTelemetry(header, line1, line2, col1, col2, ledColors, headerBg) {
      const leds = ledColors || ["#22C55E", "#2EA8FF", "#FFC42E"];
      const hBg = headerBg || "#2EA8FF";
      const key = [header, line1, line2, col1, col2, hBg, leds.join(",")].join("|");
      return draw(key, function (c, ww, hh) {
        c.fillStyle = "#223047";
        c.fillRect(0, 0, ww, hh);
        c.strokeStyle = "#141B2D";
        c.lineWidth = 10;
        c.strokeRect(5, 5, ww - 10, hh - 10);

        c.fillStyle = hBg;
        c.fillRect(24, 24, ww - 48, 62);
        c.strokeStyle = "#141B2D";
        c.lineWidth = 6;
        c.strokeRect(24, 24, ww - 48, 62);
        c.fillStyle = "#141B2D";
        c.font = "900 38px 'Segoe UI', Arial, sans-serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(header, ww / 2, 57);

        c.fillStyle = "#0E1626";
        c.fillRect(24, 108, ww - 48, 128);
        c.strokeStyle = col1;
        c.lineWidth = 5;
        c.strokeRect(24, 108, ww - 48, 128);
        c.fillStyle = col1;
        c.font = "900 38px 'Segoe UI', Arial, sans-serif";
        c.fillText(line1, ww / 2, 155);
        c.fillStyle = col2;
        c.font = "800 26px 'Segoe UI', Arial, sans-serif";
        c.fillText(line2, ww / 2, 204);

        for (let i = 0; i < Math.min(3, leds.length); i++) {
          c.fillStyle = leds[i];
          c.beginPath();
          c.arc(64 + i * 64, 272, 16, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = "#141B2D";
          c.lineWidth = 4;
          c.stroke();
        }
        c.fillStyle = "#141B2D";
        for (let y = 310; y < hh - 26; y += 14) {
          c.fillRect(32, y, ww - 64, 7);
        }
      });
    }

    return {
      canvas: canvas,
      ctx: ctx,
      texture: texture,
      draw: draw,
      drawTelemetry: drawTelemetry,
    };
  }

  // --------------------------------------------------------------------------
  // 5. Reusable Living 3D Cel-Shaded Environment Builders
  // --------------------------------------------------------------------------

  // 5A. Sky Dome, Sun Disc & Tightly-Overlapped Multi-Puff Drifting Clouds
  function buildSkyAndClouds(scene, opts) {
    const o = opts || {};
    const group = new THREE.Group();
    scene.add(group);

    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(o.radius || 350, 24, 18),
      new THREE.MeshBasicMaterial({
        map: createSkyTexture(),
        side: THREE.BackSide,
        fog: false,
      })
    );
    group.add(skyDome);

    const sunPos = o.sunPos || [110, 125, -165];
    const sunDisc = new THREE.Mesh(
      new THREE.SphereGeometry(o.sunRadius || 14, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0xfff099, fog: false })
    );
    sunDisc.position.set(sunPos[0], sunPos[1], sunPos[2]);
    group.add(sunDisc);

    const cloudsGroup = new THREE.Group();
    group.add(cloudsGroup);
    const cloudTopMat = makeToonMat(0xffffff, { emissive: 0xd8f0ff, emissiveIntensity: 0.22 });
    const cloudBaseMat = makeToonMat(0xcde8fc, { emissive: 0x9bd2fa, emissiveIntensity: 0.14 });
    const cloudSph = new THREE.SphereGeometry(1, 12, 10);
    const cloudCount = o.cloudCount || 14;
    const cloudData = [];

    for (let i = 0; i < cloudCount; i++) {
      const cg = new THREE.Group();
      const baseR = 3.1 + hash01(i * 11) * 1.6;
      const belly = new THREE.Mesh(cloudSph, cloudBaseMat);
      belly.scale.set(baseR * 2.15, baseR * 0.62, baseR * 1.05);
      belly.position.set(0, -baseR * 0.22, 0);
      cg.add(belly);

      const puffSpecs = [
        [0, baseR * 0.25, 0, 1.15, 0.92, 0.95],
        [-baseR * 0.95, baseR * 0.02, 0.15, 0.88, 0.72, 0.82],
        [baseR * 0.95, baseR * 0.04, -0.1, 0.92, 0.75, 0.84],
        [-baseR * 1.55, -baseR * 0.12, 0.05, 0.65, 0.55, 0.7],
        [baseR * 1.58, -baseR * 0.1, 0.05, 0.68, 0.56, 0.72],
      ];
      for (let p = 0; p < puffSpecs.length; p++) {
        const ps = puffSpecs[p];
        const m = new THREE.Mesh(cloudSph, cloudTopMat);
        m.scale.set(baseR * ps[3], baseR * ps[4], baseR * ps[5]);
        m.position.set(ps[0], ps[1], ps[2]);
        cg.add(m);
      }

      const x0 = -125 + (i / cloudCount) * 260;
      const y0 = 50 + hash01(i * 17) * 17;
      const z0 = -100 + hash01(i * 23) * 105;
      cg.position.set(x0, y0, z0);
      cloudsGroup.add(cg);
      cloudData.push({
        g: cg,
        x0: x0,
        y0: y0,
        speed: 0.42 + hash01(i * 31) * 0.36,
        phase: i * 1.3,
      });
    }

    function update(t) {
      for (let i = 0; i < cloudData.length; i++) {
        const cd = cloudData[i];
        cd.g.position.x = ((cd.x0 + t * cd.speed + 145) % 290) - 145;
        cd.g.position.y = cd.y0 + Math.sin(t * 0.65 + cd.phase) * 0.65;
      }
    }

    return { group: group, cloudsGroup: cloudsGroup, sunDisc: sunDisc, update: update };
  }

  // 5B. Rolling Meadow/Mountain Terrain + Winding Turquoise River + Swaying Trees
  function defaultRiverCenterX(z) {
    if (z < -19) return -4;
    const u = (z + 19) / 85;
    return -4 - 28 * Math.pow(clamp01(u), 0.72) - Math.sin(u * Math.PI * 2.1) * 5.2;
  }

  function buildRollingTerrainAndRiver(scene, opts) {
    const o = opts || {};
    const group = new THREE.Group();
    scene.add(group);

    const riverCenterX = o.riverCenterX || defaultRiverCenterX;
    const flatZones = o.flatZones || [
      { x: -62, z: 18, rx: 17, rz: 16 },
      { x: 6, z: 1, rx: 34, rz: 18 },
      { x: 82, z: -6, rx: 32, rz: 28 },
    ];

    function terrainHeight(x, z) {
      let flatMask = 1.0;
      for (let i = 0; i < flatZones.length; i++) {
        const fz = flatZones[i];
        const d = Math.hypot((x - fz.x) / fz.rx, (z - fz.z) / fz.rz);
        flatMask *= smoothstep((d - 0.86) / 0.55);
      }

      let h =
        (Math.sin(x * 0.045 + 0.6) * Math.cos(z * 0.055) * 4.5 +
          Math.sin(x * 0.09 - z * 0.07) * 2.0 +
          2.6) *
        flatMask;

      if (z < -22) {
        const mRamp = smoothstep((-22 - z) / 24);
        const damValley = smoothstep((Math.abs(x + 4) - 14) / 11);
        const ridge =
          (18 +
            14 * Math.abs(Math.sin(x * 0.052 + 0.4)) +
            8 * Math.cos(z * 0.045 + x * 0.03)) *
          mRamp *
          (0.24 + 0.76 * damValley);
        h = Math.max(h, ridge);
      }

      // Flanking canyon abutments behind dam
      const leftAbut = Math.exp(-Math.pow((x + 27) / 14, 2) - Math.pow((z + 36) / 18, 2)) * 22.0;
      const leftRidge = Math.exp(-Math.pow((x + 48) / 22, 2) - Math.pow((z + 44) / 24, 2)) * 25.0;
      const rightAbut = Math.exp(-Math.pow((x - 19) / 14, 2) - Math.pow((z + 42) / 22, 2)) * 21.0;
      h = Math.max(h, leftAbut, leftRidge, rightAbut);

      if (z > -21 && z < 88) {
        const rx = riverCenterX(z);
        const distR = Math.abs(x - rx);
        const riverCut = 1 - smoothstep((distR - 3.6) / 4.2);
        h = lerp(h, -1.5, riverCut);
      }

      if (z <= -30 && z >= -95 && Math.abs(x + 4) < 17) {
        const resMask = 1 - smoothstep((Math.abs(x + 4) - 11) / 6);
        h = lerp(h, 6.0, resMask);
      }

      return h;
    }

    const gradMap = getSharedToonGradient();
    const terrainGeo = new THREE.PlaneGeometry(340, 260, 84, 64);
    terrainGeo.rotateX(-Math.PI / 2);
    const posAttr = terrainGeo.attributes.position;
    const colArr = new Float32Array(posAttr.count * 3);
    const cMeadow = new THREE.Color(0x3b9c42);
    const cHill = new THREE.Color(0x2b7e38);
    const cRock = new THREE.Color(0x4e6073);
    const cSnow = new THREE.Color(0xe6f2ff);
    const cSand = new THREE.Color(0xb8a372);
    const tmpCol = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const x = posAttr.getX(i);
      const z = posAttr.getZ(i);
      const y = terrainHeight(x, z);
      posAttr.setY(i, y);
      if (y < -0.35) tmpCol.copy(cSand);
      else if (y < 4.5) tmpCol.copy(cMeadow);
      else if (y < 16.0) tmpCol.copy(cHill);
      else if (y < 29.5) tmpCol.copy(cRock);
      else tmpCol.copy(cSnow);
      colArr[i * 3] = tmpCol.r;
      colArr[i * 3 + 1] = tmpCol.g;
      colArr[i * 3 + 2] = tmpCol.b;
    }
    terrainGeo.setAttribute("color", new THREE.BufferAttribute(colArr, 3));
    terrainGeo.computeVertexNormals();
    group.add(
      new THREE.Mesh(
        terrainGeo,
        new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: gradMap })
      )
    );

    // Winding Turquoise 3D River Ribbon + Animated Foam Chevrons
    const waterTex = createWaterTex();
    const riverMat = new THREE.MeshToonMaterial({
      color: 0x2fb9eb,
      map: waterTex,
      gradientMap: gradMap,
      emissive: 0x0b4b6c,
      emissiveIntensity: 0.22,
    });
    const rSegs = 48;
    const rVerts = [];
    const rUvs = [];
    const rIndices = [];
    for (let i = 0; i <= rSegs; i++) {
      const z = -20 + (i / rSegs) * 105;
      const cx = riverCenterX(z);
      const halfW = 4.5 + Math.sin(i * 0.25) * 0.7;
      rVerts.push(cx - halfW, -0.32, z, cx + halfW, -0.32, z);
      rUvs.push(0, i / 4, 1, i / 4);
      if (i < rSegs) {
        const b = i * 2;
        rIndices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
      }
    }
    const riverGeo = new THREE.BufferGeometry();
    riverGeo.setAttribute("position", new THREE.Float32BufferAttribute(rVerts, 3));
    riverGeo.setAttribute("uv", new THREE.Float32BufferAttribute(rUvs, 2));
    riverGeo.setIndex(rIndices);
    riverGeo.computeVertexNormals();
    group.add(new THREE.Mesh(riverGeo, riverMat));

    const riverRipples = [];
    const ripMat = new THREE.MeshBasicMaterial({ color: 0xe6faff, transparent: true, opacity: 0.78 });
    const ripGeo = new THREE.BoxGeometry(2.4, 0.08, 0.42);
    for (let i = 0; i < 12; i++) {
      const rm = new THREE.Mesh(ripGeo, ripMat);
      group.add(rm);
      riverRipples.push({ mesh: rm, offset: i / 12, lane: ((i % 3) - 1) * 1.4 });
    }

    // Swaying Pine & Broadleaf Trees (with clear-zone filtering)
    const treesGroup = new THREE.Group();
    group.add(treesGroup);
    const trunkMat = makeToonMat(0x7c4b27);
    const pineMat1 = makeToonMat(0x21894e);
    const pineMat2 = makeToonMat(0x186f42);
    const leafMat = makeToonMat(0x3fb349);
    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.34, 1.8, 7);
    const coneGeo1 = new THREE.ConeGeometry(1.75, 2.8, 7);
    const coneGeo2 = new THREE.ConeGeometry(1.35, 2.4, 7);
    const coneGeo3 = new THREE.ConeGeometry(0.95, 1.9, 7);
    const bushSph = new THREE.SphereGeometry(1.35, 8, 7);
    const treeEntries = [];

    function spawnTree(x, z, scale, isPine, seed) {
      const y = terrainHeight(x, z);
      if (y < 0.0 || y > 16.0) return;
      const tg = new THREE.Group();
      tg.position.set(x, y, z);
      tg.scale.setScalar(scale || 1.0);
      addCel(tg, trunkGeo, trunkMat, { pos: [0, 0.9, 0], edges: false });
      const canopy = new THREE.Group();
      tg.add(canopy);
      if (isPine) {
        addCel(canopy, coneGeo1, pineMat2, { pos: [0, 2.4, 0], hull: 0.08, edges: false });
        addCel(canopy, coneGeo2, pineMat1, { pos: [0, 3.8, 0], hull: 0.07, edges: false });
        addCel(canopy, coneGeo3, pineMat1, { pos: [0, 5.0, 0], hull: 0.06, edges: false });
      } else {
        addCel(canopy, bushSph, leafMat, { pos: [0, 2.8, 0], hull: 0.09, edges: false });
        addCel(canopy, bushSph, pineMat1, { pos: [0.8, 2.4, 0.4], scale: 0.72, hull: 0.07, edges: false });
        addCel(canopy, bushSph, leafMat, { pos: [-0.7, 2.5, -0.3], scale: 0.68, hull: 0.07, edges: false });
      }
      treesGroup.add(tg);
      treeEntries.push({ canopy: canopy, phase: (seed || 1) * 1.73 });
    }

    const treeCount = o.treeCount !== undefined ? o.treeCount : 120;
    const clearCheck =
      o.isTreeBlocked ||
      function (tx, tz) {
        if (Math.hypot(tx + 62, tz - 18) < 15.0) return true;
        if (tx > -16 && tx < 36 && tz > -20 && tz < 19) return true;
        if (tx > 14 && tx < 40 && tz > -56 && tz < -6) return true;
        if (tx > 52 && tx < 110 && tz > -32 && tz < 20) return true;
        if (Math.abs(tx - riverCenterX(tz)) < 7.0) return true;
        if (tz > 12 && tz < 34 && tx > -75 && tx < 95 && Math.abs(tz - 21) < 5.0) return true;
        return false;
      };

    for (let i = 0; i < treeCount; i++) {
      const tx = -112 + hash01(i * 13 + 3) * 235;
      const tz = -52 + hash01(i * 19 + 7) * 105;
      if (clearCheck(tx, tz)) continue;
      spawnTree(tx, tz, 0.85 + hash01(i * 29) * 0.78, hash01(i * 37) > 0.35, i);
    }

    function update(t) {
      waterTex.offset.y = -t * 0.48;
      for (let i = 0; i < riverRipples.length; i++) {
        const rr = riverRipples[i];
        const u = (t * 0.095 + rr.offset) % 1;
        const rz = -18 + u * 96;
        const rx = riverCenterX(rz) + rr.lane;
        rr.mesh.position.set(rx, -0.24, rz);
        const rxNext = riverCenterX(rz + 1.5);
        rr.mesh.rotation.y = Math.atan2(rxNext - riverCenterX(rz), 1.5);
      }
      for (let i = 0; i < treeEntries.length; i++) {
        const te = treeEntries[i];
        te.canopy.rotation.z = Math.sin(t * 1.45 + te.phase) * 0.036;
        te.canopy.rotation.x = Math.cos(t * 1.12 + te.phase) * 0.022;
      }
    }

    return {
      group: group,
      riverCenterX: riverCenterX,
      terrainHeight: terrainHeight,
      spawnTree: spawnTree,
      update: update,
    };
  }

  // 5C. Cozy 3D Cutaway Suburban House (Emerald Sofa, Switch, Progressive Wire Beads, Non-Whiteout Bulb <= 0.55)
  function buildCutawayHouse(scene, pos, opts) {
    const p = pos || [-62, 0, 18];
    const o = opts || {};
    const switchOnTime = o.switchOnTime !== undefined ? o.switchOnTime : 0.5;
    const bulbOnTime = o.bulbOnTime !== undefined ? o.bulbOnTime : 1.72;

    const houseGroup = new THREE.Group();
    houseGroup.position.set(p[0], p[1], p[2]);
    scene.add(houseGroup);

    const clapMat = makeToonMat(0xffffff, { map: createClapboardTex() });
    const plasterMat = makeToonMat(0xebd8b0);
    const roofMat = makeToonMat(0x3f506b);
    const trimMat = makeToonMat(0xf1f5f9);
    const leafMat = makeToonMat(0x3fb349);

    addCel(houseGroup, new THREE.BoxGeometry(22, 0.25, 18), makeToonMat(0x47ab4a), { pos: [0, 0.12, 1], edges: 35 });
    addCel(houseGroup, new THREE.BoxGeometry(3.2, 0.28, 7.5), makeToonMat(0xcbd5e1), { pos: [0, 0.14, 7.5] });
    addCel(houseGroup, new THREE.BoxGeometry(15.2, 0.55, 10.2), makeToonMat(0xffffff, { map: createWoodFloorTex() }), {
      pos: [0, 0.52, 0],
    });
    addCel(houseGroup, new THREE.BoxGeometry(15.2, 8.6, 0.65), plasterMat, { pos: [0, 5.05, -4.8] });
    addCel(houseGroup, new THREE.BoxGeometry(0.65, 8.6, 10.2), clapMat, { pos: [-7.35, 5.05, 0] });
    addCel(houseGroup, new THREE.BoxGeometry(0.65, 8.6, 10.2), clapMat, { pos: [7.35, 5.05, 0] });
    addCel(houseGroup, new THREE.BoxGeometry(15.6, 0.45, 10.4), trimMat, { pos: [0, 9.45, 0] });

    const roofShape = new THREE.Shape();
    roofShape.moveTo(-8.8, 0);
    roofShape.lineTo(0, 4.4);
    roofShape.lineTo(8.8, 0);
    roofShape.closePath();
    const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: 11.4, bevelEnabled: false });
    roofGeo.translate(0, 0, -5.7);
    addCel(houseGroup, roofGeo, roofMat, { pos: [0, 9.6, 0], edges: 20 });
    addCel(houseGroup, new THREE.BoxGeometry(1.7, 3.6, 1.7), makeToonMat(0xb84c3a), {
      pos: [-4.6, 12.2, -1.6],
      hull: 0.06,
    });

    // Window, framed art, rug
    addCel(
      houseGroup,
      new THREE.BoxGeometry(3.2, 3.0, 0.25),
      makeToonMat(0x70c7fa, { emissive: 0x2ea0eb, emissiveIntensity: 0.2 }),
      { pos: [-4.2, 5.8, -4.38] }
    );
    addCel(houseGroup, new THREE.BoxGeometry(3.4, 0.22, 0.34), trimMat, { pos: [-4.2, 5.8, -4.32] });
    addCel(houseGroup, new THREE.BoxGeometry(0.22, 3.2, 0.34), trimMat, { pos: [-4.2, 5.8, -4.32] });
    addCel(houseGroup, new THREE.BoxGeometry(2.1, 1.6, 0.16), makeToonMat(0x3f4e66), { pos: [0.3, 6.2, -4.4] });
    addCel(houseGroup, new THREE.BoxGeometry(1.75, 1.25, 0.19), makeToonMat(0xf5c542), {
      pos: [0.3, 6.2, -4.38],
      edges: false,
    });
    addCel(houseGroup, new THREE.BoxGeometry(7.2, 0.08, 4.4), makeToonMat(0xf6e6b8), { pos: [-1.0, 0.84, 0.5] });

    // Emerald sofa + coral pillows + coffee table + plant
    const sofaMat = makeToonMat(0x1f826d);
    const sofaDarkMat = makeToonMat(0x176656);
    const cushionMat = makeToonMat(0xeb6a38);
    addCel(houseGroup, new THREE.BoxGeometry(6.4, 1.2, 2.5), sofaMat, { pos: [-1.2, 1.45, -2.5], hull: 0.05 });
    addCel(houseGroup, new THREE.BoxGeometry(6.4, 1.7, 0.75), sofaMat, { pos: [-1.2, 2.55, -3.4], hull: 0.05 });
    addCel(houseGroup, new THREE.BoxGeometry(0.85, 1.9, 2.6), sofaDarkMat, { pos: [-4.45, 1.85, -2.5], hull: 0.05 });
    addCel(houseGroup, new THREE.BoxGeometry(0.85, 1.9, 2.6), sofaDarkMat, { pos: [2.05, 1.85, -2.5], hull: 0.05 });
    addCel(houseGroup, new THREE.BoxGeometry(1.35, 1.1, 0.55), cushionMat, {
      pos: [-2.8, 2.55, -2.75],
      rot: [-0.15, 0.12, 0.1],
      hull: 0.04,
    });
    addCel(houseGroup, new THREE.BoxGeometry(1.35, 1.1, 0.55), cushionMat, {
      pos: [0.4, 2.55, -2.75],
      rot: [-0.15, -0.14, -0.08],
      hull: 0.04,
    });
    addCel(houseGroup, new THREE.BoxGeometry(3.2, 0.25, 1.5), makeToonMat(0x9a5d30), {
      pos: [-1.2, 1.75, 0.9],
      hull: 0.04,
    });
    [[-2.5, 0.3], [0.1, 0.3], [-2.5, 1.5], [0.1, 1.5]].forEach(function (lp) {
      addCel(houseGroup, new THREE.CylinderGeometry(0.1, 0.1, 0.9, 6), makeToonMat(0x6e401e), {
        pos: [lp[0], 1.25, lp[1]],
        edges: false,
      });
    });
    addCel(houseGroup, new THREE.CylinderGeometry(0.6, 0.44, 1.1, 8), makeToonMat(0xc96528), {
      pos: [-5.8, 1.35, -2.6],
      hull: 0.04,
    });
    addCel(houseGroup, new THREE.SphereGeometry(0.95, 8, 7), leafMat, {
      pos: [-5.8, 2.5, -2.6],
      hull: 0.05,
      edges: false,
    });

    // Conduit pipes + progressive racing energy beads
    const preSwitchCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(7.1, 4.9, -4.3),
      new THREE.Vector3(5.8, 4.9, -4.3),
      new THREE.Vector3(4.6, 4.9, -4.3),
    ]);
    const postSwitchCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(4.5, 5.1, -4.3),
        new THREE.Vector3(4.5, 8.95, -4.3),
        new THREE.Vector3(0.0, 8.95, -4.3),
        new THREE.Vector3(0.0, 8.95, -0.6),
        new THREE.Vector3(0.0, 7.65, -0.6),
      ],
      false,
      "catmullrom",
      0.04
    );
    const conduitMat = makeToonMat(0x2b364d);
    addCel(houseGroup, new THREE.TubeGeometry(preSwitchCurve, 12, 0.14, 8, false), conduitMat, { edges: false });
    addCel(houseGroup, new THREE.TubeGeometry(postSwitchCurve, 44, 0.14, 8, false), conduitMat, { edges: false });

    const beadGeo = new THREE.SphereGeometry(0.24, 8, 8);
    const beadMat = new THREE.MeshBasicMaterial({ color: 0xffd43b });
    const preBeads = [];
    for (let i = 0; i < 3; i++) {
      const bm = new THREE.Mesh(beadGeo, beadMat);
      houseGroup.add(bm);
      preBeads.push(bm);
    }
    const houseBeads = [];
    for (let i = 0; i < 10; i++) {
      const bm = new THREE.Mesh(beadGeo, beadMat);
      houseGroup.add(bm);
      houseBeads.push(bm);
    }

    // Wall Light Switch
    const switchGroup = new THREE.Group();
    switchGroup.position.set(4.5, 4.6, -4.32);
    houseGroup.add(switchGroup);
    addCel(switchGroup, new THREE.BoxGeometry(1.15, 1.75, 0.24), makeToonMat(0xeef2f7), { hull: 0.04 });
    const switchLeverMat = makeToonMat(0xe63946);
    const switchLever = addCel(switchGroup, new THREE.BoxGeometry(0.42, 0.72, 0.42), switchLeverMat, {
      pos: [0, 0, 0.22],
      hull: 0.03,
    });

    // Hanging Ceiling Bulb (intensity strictly capped <= 0.55 to prevent room whiteout!)
    const bulbGroup = new THREE.Group();
    bulbGroup.position.set(0, 7.6, -0.6);
    houseGroup.add(bulbGroup);
    addCel(bulbGroup, new THREE.CylinderGeometry(0.08, 0.08, 1.6, 8), makeToonMat(0x1f2937), {
      pos: [0, 0.85, 0],
      edges: false,
    });
    addCel(bulbGroup, new THREE.CylinderGeometry(0.44, 0.52, 0.65, 12), makeToonMat(0x64748b), {
      pos: [0, 0.05, 0],
      hull: 0.04,
    });
    const bulbGlassMat = makeToonMat(0xcfd9e6, { emissive: 0xffcc29, emissiveIntensity: 0.0 });
    addCel(bulbGroup, new THREE.SphereGeometry(0.92, 16, 14), bulbGlassMat, {
      pos: [0, -0.92, 0],
      hull: 0.06,
      edges: false,
    });
    const bulbHaloMat = new THREE.MeshBasicMaterial({
      color: 0xffe466,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const bulbHalo = new THREE.Mesh(new THREE.SphereGeometry(2.35, 16, 14), bulbHaloMat);
    bulbHalo.position.set(0, -0.92, 0);
    bulbGroup.add(bulbHalo);

    const bulbRays = new THREE.Group();
    bulbRays.position.set(0, -0.92, 0);
    bulbGroup.add(bulbRays);
    const rayMat = new THREE.MeshBasicMaterial({ color: 0xffc824, transparent: true, opacity: 0.0 });
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.14, 1.15, 6), rayMat);
      ray.position.set(Math.cos(ang) * 1.9, Math.sin(ang) * 1.9, 0);
      ray.rotation.z = ang - Math.PI / 2;
      bulbRays.add(ray);
    }
    const houseBulbLight = new THREE.PointLight(0xffd24c, 0.0, 14);
    houseBulbLight.position.set(p[0], p[1] + 6.5, p[2] - 0.5);
    scene.add(houseBulbLight);

    // Picket fence
    for (let i = 0; i < 7; i++) {
      addCel(houseGroup, new THREE.BoxGeometry(0.24, 1.5, 0.24), trimMat, {
        pos: [8.4 + i * 0.75, 0.85, 2.5],
        edges: false,
      });
    }
    addCel(houseGroup, new THREE.BoxGeometry(5.2, 0.2, 0.18), trimMat, { pos: [10.6, 1.25, 2.5], edges: false });
    addCel(houseGroup, new THREE.BoxGeometry(5.2, 0.2, 0.18), trimMat, { pos: [10.6, 0.65, 2.5], edges: false });

    function update(t, state) {
      const st = state || {};
      const swOn = st.switchOn !== undefined ? !!st.switchOn : t >= switchOnTime;
      switchLever.rotation.x = swOn ? -0.45 : 0.45;
      switchLever.position.y = swOn ? 0.14 : -0.14;
      switchLeverMat.color.setHex(swOn ? 0x22c55e : 0xe63946);

      for (let i = 0; i < preBeads.length; i++) {
        const u = (t * 0.55 + i / preBeads.length) % 1;
        preSwitchCurve.getPoint(u, preBeads[i].position);
      }
      const frontU = clamp01((t - switchOnTime) / Math.max(0.1, bulbOnTime - switchOnTime));
      for (let i = 0; i < houseBeads.length; i++) {
        if (!swOn) {
          houseBeads[i].visible = false;
        } else {
          const u = (t * 0.72 + i / houseBeads.length) % 1;
          const active = u <= frontU;
          houseBeads[i].visible = active;
          if (active) postSwitchCurve.getPoint(u, houseBeads[i].position);
        }
      }

      const bulbPower =
        st.bulbPower !== undefined
          ? clamp01(st.bulbPower)
          : swOn
            ? clamp01((t - bulbOnTime) / 0.24)
            : 0;
      bulbGlassMat.color.setHex(bulbPower > 0.35 ? 0xffe466 : 0xcfd9e6);
      bulbGlassMat.emissiveIntensity = bulbPower * 1.15;
      bulbHaloMat.opacity = bulbPower * 0.34;
      bulbHalo.scale.setScalar(0.86 + bulbPower * 0.24 + 0.06 * Math.sin(t * 8));
      rayMat.opacity = bulbPower * 0.9;
      bulbRays.rotation.z = t * 0.48;
      houseBulbLight.intensity = Math.min(0.55, bulbPower * 0.55);
    }

    return { group: houseGroup, bulbLight: houseBulbLight, update: update };
  }

  // 5D. Sunlit 3D Cel-Shaded City Skyline + Optional Rooftop A/C Units
  function buildCitySkyline(scene, pos, opts) {
    const p = pos || [82, 0, -6];
    const o = opts || {};
    const withACs = o.withACs !== false;

    const cityGroup = new THREE.Group();
    cityGroup.position.set(p[0], p[1], p[2]);
    scene.add(cityGroup);

    addCel(cityGroup, new THREE.BoxGeometry(54, 0.35, 50), makeToonMat(0x7c8fa6), { pos: [0, 0.17, 0] });

    const cityWindowMats = [];
    // Local offsets centered around (0, 0, 0) matching original (82, 0, -6) layout
    const bldgSpecs = [
      [-14, -4, 7.5, 22, 7.5, "#546985", 3, 7],
      [-5, -8, 8.5, 31, 8.5, "#465B78", 4, 9],
      [5, -12, 9.0, 35, 9.0, "#506D91", 4, 10],
      [15, -6, 8.0, 26, 8.0, "#CC8460", 3, 8],
      [-7, 4, 7.0, 20, 7.0, "#667E9C", 3, 6],
      [3, 3, 8.5, 29, 8.5, "#445D7B", 4, 9],
      [13, 5, 7.5, 23, 7.5, "#5A7C9E", 3, 7],
      [22, 1, 7.0, 19, 7.0, "#BA6E56", 3, 6],
      [-8, 15, 6.8, 17, 6.8, "#526B8A", 3, 5],
      [2, 16, 7.8, 22, 7.8, "#435975", 3, 7],
      [12, 15, 7.2, 18, 7.2, "#C48A5C", 3, 6],
      [-17, -16, 7.2, 24, 7.2, "#486182", 3, 8],
      [-2, -19, 8.5, 28, 8.5, "#3E5470", 4, 9],
      [14, -18, 8.0, 24, 8.0, "#587694", 3, 8],
    ];

    bldgSpecs.forEach(function (b, idx) {
      const bx = b[0], bz = b[1], bw = b[2], bh = b[3], bd = b[4], colHex = b[5], cols = b[6], rows = b[7];
      const wallTex = createBuildingWindowTex(cols, rows, colHex, "#24334A");
      const emTex = createWindowEmissiveTex(cols, rows);
      const sideMat = makeToonMat(0xffffff, {
        map: wallTex,
        emissive: 0xffcf40,
        emissiveMap: emTex,
        emissiveIntensity: 0.9,
      });
      const topMat = makeToonMat(colHex);
      cityWindowMats.push(sideMat);
      addCel(
        cityGroup,
        new THREE.BoxGeometry(bw, bh, bd),
        [sideMat, sideMat, topMat, topMat, sideMat, sideMat],
        { pos: [bx, bh * 0.5 + 0.3, bz], hull: 0.14 }
      );
      if (bh >= 24) {
        addCel(cityGroup, new THREE.BoxGeometry(bw * 0.45, 2.2, bd * 0.45), makeToonMat(0x324259), {
          pos: [bx, bh + 1.4, bz],
        });
        if (idx % 2 === 0) {
          addCel(cityGroup, new THREE.CylinderGeometry(0.1, 0.22, 6.0, 6), makeToonMat(0xdbe4ef), {
            pos: [bx, bh + 5.2, bz],
            edges: false,
          });
        }
      }
    });

    const acUnits = [];
    if (withACs) {
      const acTowerGroup = new THREE.Group();
      acTowerGroup.position.set(-20, 0.3, 13.5);
      cityGroup.add(acTowerGroup);
      const acWallMat = makeToonMat(0xffffff, {
        map: createBuildingWindowTex(4, 5, "#506988", "#223047"),
        emissive: 0xffcf40,
        emissiveMap: createWindowEmissiveTex(4, 5),
        emissiveIntensity: 0.9,
      });
      cityWindowMats.push(acWallMat);
      addCel(
        acTowerGroup,
        new THREE.BoxGeometry(13.6, 14.2, 8.8),
        [acWallMat, acWallMat, makeToonMat(0xb6c4d4), makeToonMat(0x3f4f66), acWallMat, acWallMat],
        { pos: [0, 7.1, 0], hull: 0.12 }
      );
      addCel(acTowerGroup, new THREE.BoxGeometry(14.0, 0.65, 0.45), makeToonMat(0x3f4f66), { pos: [0, 14.5, 4.3] });
      addCel(acTowerGroup, new THREE.BoxGeometry(14.0, 0.65, 0.45), makeToonMat(0x3f4f66), { pos: [0, 14.5, -4.3] });

      for (let i = 0; i < 4; i++) {
        const ug = new THREE.Group();
        ug.position.set(-4.5 + i * 3.0, 14.25, 0.2);
        acTowerGroup.add(ug);
        addCel(ug, new THREE.BoxGeometry(2.35, 1.95, 2.35), makeToonMat(0xdce5f0), { pos: [0, 0.98, 0], hull: 0.06 });
        addCel(ug, new THREE.BoxGeometry(1.7, 1.25, 0.14), makeToonMat(0x2c3a50), { pos: [0, 0.95, 1.18] });
        addCel(ug, new THREE.CylinderGeometry(0.95, 0.95, 0.26, 16), makeToonMat(0x1b2436), { pos: [0, 2.02, 0] });

        const fanPivot = new THREE.Group();
        fanPivot.position.set(0, 2.12, 0);
        ug.add(fanPivot);
        const fanMat = makeToonMat(0x28a4fa);
        addCel(fanPivot, new THREE.BoxGeometry(1.65, 0.1, 0.34), fanMat, { edges: false });
        addCel(fanPivot, new THREE.BoxGeometry(0.34, 0.1, 1.65), fanMat, { edges: false });
        addCel(fanPivot, new THREE.CylinderGeometry(0.24, 0.24, 0.18, 10), makeToonMat(0xffc42e), { edges: false });

        const ledMat = makeToonMat(0x475569, { emissive: 0xff3333, emissiveIntensity: 0.0 });
        addCel(ug, new THREE.SphereGeometry(0.22, 8, 8), ledMat, { pos: [0.85, 1.65, 1.15], edges: false });
        const surgeMat = new THREE.MeshBasicMaterial({ color: 0xff3f3f, transparent: true, opacity: 0.0 });
        const surgeRing = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.13, 8, 20), surgeMat);
        surgeRing.rotation.x = Math.PI / 2;
        surgeRing.position.set(0, 2.3, 0);
        ug.add(surgeRing);
        acUnits.push({ fan: fanPivot, ledMat: ledMat, surgeMat: surgeMat, surgeRing: surgeRing });
      }
    }

    function update(t, state) {
      const st = state || {};
      const glow = st.windowGlow !== undefined ? st.windowGlow : 0.95;
      const tripMask = !!st.tripFlicker;
      for (let i = 0; i < cityWindowMats.length; i++) {
        const bldgDim = tripMask && i % 3 === 0 ? 0.08 : 1.0;
        cityWindowMats[i].emissiveIntensity = glow * bldgDim;
      }

      const acOn = st.acOn !== undefined ? !!st.acOn : false;
      const acBlast = !!st.acSurge;
      for (let i = 0; i < acUnits.length; i++) {
        const ac = acUnits[i];
        const spd = acBlast ? 15.0 : acOn ? 6.5 : 1.5;
        ac.fan.rotation.y = t * spd + i * 0.9;
        ac.ledMat.color.setHex(acBlast ? 0xff3b3b : acOn ? 0x22c55e : 0x64748b);
        ac.ledMat.emissiveIntensity = acBlast ? 1.4 : 0.0;
        const pulseU = (t * 2.9 + i * 0.25) % 1;
        ac.surgeMat.opacity = acBlast ? (1 - pulseU) * 0.96 : 0;
        ac.surgeRing.scale.setScalar(0.8 + pulseU * 1.0);
        ac.surgeRing.position.y = 2.2 + pulseU * 1.85;
      }
    }

    return { group: cityGroup, windowMats: cityWindowMats, acUnits: acUnits, update: update };
  }

  // 5E. Dry-Bank Steel Lattice Pylons, Catenary Lines & Racing Golden Energy Orbs
  function buildTransmissionSpan(scene, nodeSpecs, opts) {
    const o = opts || {};
    const group = new THREE.Group();
    scene.add(group);

    const steelMat = makeToonMat(0x52637c);
    const insMat = makeToonMat(0x2ea8ff);
    const cableMat = new THREE.MeshBasicMaterial({ color: 0x1b2436 });
    const beadMat = new THREE.MeshBasicMaterial({ color: o.beadColor || 0xffd43b });
    const beadGeo = new THREE.SphereGeometry(o.beadRadius || 0.36, 8, 8);
    const terrainHeight = o.terrainHeight || function () { return 0; };
    const dirSign = o.dirSign || 1;

    function buildPylon(x, z, rotY) {
      const y = Math.max(0, terrainHeight(x, z));
      const pg = new THREE.Group();
      pg.position.set(x, y, z);
      pg.rotation.y = rotY || 0;
      const legGeo = new THREE.CylinderGeometry(0.14, 0.24, 15.2, 6);
      [
        [-1.3, -1.3, 0.07, -0.07],
        [1.3, -1.3, -0.07, -0.07],
        [-1.3, 1.3, 0.07, 0.07],
        [1.3, 1.3, -0.07, 0.07],
      ].forEach(function (lo) {
        addCel(pg, legGeo, steelMat, {
          pos: [lo[0] * 0.65, 7.5, lo[1] * 0.65],
          rot: [lo[3], 0, lo[2]],
          edges: false,
        });
      });
      [3.5, 7.0, 10.5, 13.8].forEach(function (hy, idx) {
        const w = 2.6 - idx * 0.45;
        addCel(pg, new THREE.BoxGeometry(w, 0.22, w), steelMat, { pos: [0, hy, 0], edges: false });
      });
      addCel(pg, new THREE.BoxGeometry(0.42, 0.42, 6.8), steelMat, { pos: [0, 13.6, 0] });
      addCel(pg, new THREE.BoxGeometry(0.38, 0.38, 5.0), steelMat, { pos: [0, 11.2, 0] });
      [-3.0, 0, 3.0].forEach(function (iz) {
        addCel(pg, new THREE.CylinderGeometry(0.16, 0.16, 0.9, 6), insMat, { pos: [0, 13.0, iz], edges: false });
      });
      group.add(pg);
      const r = rotY || 0;
      return [-3.0, 0, 3.0].map(function (iz) {
        return new THREE.Vector3(x + Math.sin(r) * iz, y + 12.6, z + Math.cos(r) * iz);
      });
    }

    // Resolve nodes: either pre-built [Vector3, Vector3, Vector3] or { pylon: [x, z, rotY] }
    const resolvedNodes = (nodeSpecs || []).map(function (ns) {
      if (ns && ns.pylon) return buildPylon(ns.pylon[0], ns.pylon[1], ns.pylon[2]);
      return ns;
    });

    const beads = [];
    for (let i = 0; i < resolvedNodes.length - 1; i++) {
      for (let phase = 0; phase < 3; phase++) {
        const p0 = resolvedNodes[i][phase];
        const p1 = resolvedNodes[i + 1][phase];
        const mid = p0.clone().lerp(p1, 0.5);
        mid.y -= o.sag || 1.85;
        const curve = new THREE.QuadraticBezierCurve3(p0, mid, p1);
        group.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.085, 5, false), cableMat));
        for (let k = 0; k < 3; k++) {
          const bm = new THREE.Mesh(beadGeo, beadMat);
          group.add(bm);
          beads.push({ mesh: bm, curve: curve, offset: (k + phase * 0.33) / 3, dir: dirSign });
        }
      }
    }

    function update(t, state) {
      const st = state || {};
      const speed = st.speed !== undefined ? st.speed : 0.62;
      const scale = st.scale !== undefined ? st.scale : 1.05;
      for (let i = 0; i < beads.length; i++) {
        const gb = beads[i];
        let u = (t * speed + gb.offset) % 1;
        if (gb.dir < 0) u = 1 - u;
        gb.curve.getPoint(u, gb.mesh.position);
        gb.mesh.scale.setScalar(scale);
        gb.mesh.visible = scale > 0.05;
      }
    }

    return { group: group, buildPylon: buildPylon, beads: beads, update: update };
  }

  // 5F. Crisp Cel-Shaded Radial Starburst Arc Flash & Sharp Jagged 3D Lightning Bolts
  function buildJaggedBoltGroup(pts, radius, mat) {
    const g = new THREE.Group();
    const up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dir = new THREE.Vector3().subVectors(b, a);
      const len = dir.length();
      if (len < 0.001) continue;
      const rTop = radius * (1 - ((i + 1) / (pts.length + 1)) * 0.45);
      const rBot = radius * (1 - (i / (pts.length + 1)) * 0.45);
      const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, len, 5), mat);
      seg.position.copy(a).add(b).multiplyScalar(0.5);
      seg.quaternion.setFromUnitVectors(up, dir.clone().normalize());
      g.add(seg);
    }
    return g;
  }

  function buildStarburstFlash(opts) {
    const o = opts || {};
    const faultGroup = new THREE.Group();
    const inkEdgeMat = getInkEdgeMat();
    const boltCoreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const boltGoldMat = new THREE.MeshBasicMaterial({ color: 0xffe44d });
    const boltCyanMat = new THREE.MeshBasicMaterial({ color: 0x45d6ff });
    const boltRedMat = new THREE.MeshBasicMaterial({ color: 0xff3b3b });

    function makeStar(points, outerR, innerR, colorHex, depth, withOutline) {
      const sh = new THREE.Shape();
      for (let i = 0; i < points * 2; i++) {
        const a = (i / (points * 2)) * Math.PI * 2;
        const r = i % 2 === 0 ? outerR : innerR;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) sh.moveTo(px, py);
        else sh.lineTo(px, py);
      }
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: false });
      geo.translate(0, 0, -depth * 0.5);
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colorHex }));
      if (withOutline) {
        mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 22), inkEdgeMat));
      }
      return mesh;
    }

    const flashOuter = makeStar(12, 2.35, 0.85, 0xffd426, 0.14, true);
    const flashMid = makeStar(10, 1.65, 0.62, 0x45d6ff, 0.18, false);
    flashMid.position.z = 0.08;
    const flashCore = makeStar(8, 1.12, 0.42, 0xffffff, 0.22, false);
    flashCore.position.z = 0.16;
    const flashCross = makeStar(10, 1.85, 0.68, 0xffe44d, 0.12, false);
    flashCross.rotation.y = Math.PI / 2;
    faultGroup.add(flashOuter, flashMid, flashCore, flashCross);

    const bolts = [];
    const boltCount = o.boltCount !== undefined ? o.boltCount : 14;
    for (let i = 0; i < boltCount; i++) {
      const ang = (i / Math.max(1, boltCount)) * Math.PI * 2 + 0.18;
      const pts = [new THREE.Vector3(0, 0, 0)];
      const stepLen = 0.85 + hash01(i * 13) * 0.35;
      for (let s = 1; s <= 5; s++) {
        const zigSign = s % 2 === 0 ? 1 : -1;
        const zigMag = (0.45 + hash01(i * 29 + s * 17) * 0.55) * zigSign;
        pts.push(
          new THREE.Vector3(
            Math.cos(ang) * (s * stepLen) - Math.sin(ang) * zigMag,
            Math.sin(ang) * (s * stepLen) + Math.cos(ang) * zigMag,
            (hash01(i * 31 + s * 11) - 0.5) * 1.1
          )
        );
      }
      const bMat = i % 4 === 0 ? boltCoreMat : i % 4 === 1 ? boltGoldMat : i % 4 === 2 ? boltCyanMat : boltRedMat;
      const bg = buildJaggedBoltGroup(pts, i % 4 === 0 ? 0.11 : 0.085, bMat);
      faultGroup.add(bg);
      bolts.push(bg);
    }

    const sparks = [];
    const sparkCount = o.sparkCount !== undefined ? o.sparkCount : 24;
    for (let i = 0; i < sparkCount; i++) {
      const sm = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 6, 6),
        i % 3 === 0 ? boltCoreMat : i % 3 === 1 ? boltGoldMat : boltRedMat
      );
      faultGroup.add(sm);
      sparks.push({
        mesh: sm,
        dx: (hash01(i * 7 + 1) - 0.5) * 2.2,
        dy: hash01(i * 11 + 2) * 1.9 - 0.4,
        dz: (hash01(i * 13 + 3) - 0.5) * 1.8,
        spd: 3.8 + hash01(i * 17) * 5.2,
      });
    }

    faultGroup.visible = false;

    function update(t, active, tStart) {
      faultGroup.visible = !!active;
      if (!active) return;
      const ft = Math.max(0, t - (tStart || 0));
      faultGroup.rotation.z = Math.sin(t * 46) * 0.42;
      flashCore.rotation.z = t * 18;
      flashCore.scale.setScalar(0.88 + 0.36 * Math.sin(t * 62));
      flashMid.rotation.z = -t * 14;
      flashMid.scale.setScalar(0.92 + 0.38 * Math.cos(t * 50));
      flashOuter.rotation.z = t * 9;
      flashOuter.scale.setScalar(0.94 + 0.34 * Math.sin(t * 42 + 1.1));
      flashCross.scale.setScalar(0.85 + 0.4 * Math.cos(t * 56));
      for (let i = 0; i < bolts.length; i++) {
        bolts[i].scale.setScalar(0.75 + 0.52 * Math.sin(t * 52 + i * 2.1));
      }
      for (let i = 0; i < sparks.length; i++) {
        const sp = sparks[i];
        const cyc = (ft * 2.5 + i * 0.17) % 1;
        sp.mesh.position.set(
          sp.dx * cyc * sp.spd,
          sp.dy * cyc * sp.spd - 2.6 * cyc * cyc,
          sp.dz * cyc * sp.spd
        );
        sp.mesh.scale.setScalar(Math.max(0.05, 1.15 - cyc));
      }
    }

    return { group: faultGroup, update: update };
  }

  // --------------------------------------------------------------------------
  // 6. Time-Weighted C1 Catmull-Rom Hermite + Quintic Long-Flight Camera Spline
  // --------------------------------------------------------------------------
  function createCameraSpline(keys, opts) {
    const o = opts || {};
    const longFlightDist = o.longFlightDist || 28;
    const driftAmpX = o.driftAmpX !== undefined ? o.driftAmpX : 0.36;
    const driftAmpY = o.driftAmpY !== undefined ? o.driftAmpY : 0.22;

    function sample(t, shakeAmp) {
      let i = 0;
      while (i < keys.length - 2 && t >= keys[i + 1].t) i++;
      const k0 = keys[Math.max(0, i - 1)];
      const k1 = keys[i];
      const k2 = keys[Math.min(keys.length - 1, i + 1)];
      const k3 = keys[Math.min(keys.length - 1, i + 2)];

      const dt1 = Math.max(0.001, k2.t - k1.t);
      const dt0 = Math.max(0.001, k1.t - k0.t);
      const dt2 = Math.max(0.001, k3.t - k2.t);
      const u = clamp01((t - k1.t) / dt1);

      const segDist = Math.hypot(k2.pos[0] - k1.pos[0], k2.pos[1] - k1.pos[1], k2.pos[2] - k1.pos[2]);
      const isLongFlight = segDist > longFlightDist;
      const tension = isLongFlight ? 0.12 : 0.42;

      function interpAxis(idx, prop) {
        const p0 = k0[prop][idx];
        const p1 = k1[prop][idx];
        const p2 = k2[prop][idx];
        const p3 = k3[prop][idx];

        if (isLongFlight) {
          return p1 + (p2 - p1) * smootherstep(u);
        }

        const vPrev = i === 0 ? (p2 - p1) / dt1 : (p1 - p0) / dt0;
        const vCurr = (p2 - p1) / dt1;
        const vNext = i >= keys.length - 2 ? (p2 - p1) / dt1 : (p3 - p2) / dt2;

        const prevDist = Math.hypot(k1.pos[0] - k0.pos[0], k1.pos[1] - k0.pos[1], k1.pos[2] - k0.pos[2]);
        const nextDist = Math.hypot(k3.pos[0] - k2.pos[0], k3.pos[1] - k2.pos[1], k3.pos[2] - k2.pos[2]);
        const m1 = (prevDist > longFlightDist ? vCurr * 0.5 : (vPrev + vCurr) * 0.5) * dt1 * (1 - tension);
        const m2 = (nextDist > longFlightDist ? vCurr * 0.5 : (vCurr + vNext) * 0.5) * dt1 * (1 - tension);

        const s = smoothstep(u) * 0.35 + u * 0.65;
        const s2 = s * s;
        const s3 = s2 * s;
        return (2 * s3 - 3 * s2 + 1) * p1 + (s3 - 2 * s2 + s) * m1 + (-2 * s3 + 3 * s2) * p2 + (s3 - s2) * m2;
      }

      const driftX = Math.sin(t * 0.92) * driftAmpX;
      const driftY = Math.cos(t * 0.68) * driftAmpY;
      const sh = shakeAmp || 0;
      const shX = sh * Math.sin(t * 78.0);
      const shY = sh * Math.cos(t * 94.0);

      return {
        pos: [interpAxis(0, "pos") + driftX + shX, interpAxis(1, "pos") + driftY + shY, interpAxis(2, "pos")],
        look: [interpAxis(0, "look") + shX * 0.5, interpAxis(1, "look") + shY * 0.5, interpAxis(2, "look")],
        fov: lerp(k1.fov || 56, k2.fov || 56, smootherstep(u)),
        isLongFlight: isLongFlight,
      };
    }

    function evalCamera(camera, t, shakeAmp) {
      const st = sample(t, shakeAmp);
      camera.position.set(st.pos[0], st.pos[1], st.pos[2]);
      camera.lookAt(st.look[0], st.look[1], st.look[2]);
      if (Math.abs(camera.fov - st.fov) > 0.01) {
        camera.fov = st.fov;
        camera.updateProjectionMatrix();
      }
      return st;
    }

    return { keys: keys, sample: sample, evalCamera: evalCamera };
  }

  // --------------------------------------------------------------------------
  // Export Public API
  // --------------------------------------------------------------------------
  const CelStudio3D = {
    // Deterministic Math
    clamp01: clamp01,
    lerp: lerp,
    smoothstep: smoothstep,
    smootherstep: smootherstep,
    easeOutBack: easeOutBack,
    hash01: hash01,
    smoothPulse: smoothPulse,
    dipIntegral: dipIntegral,

    // Cel Shading Core
    createToonGradient: createToonGradient,
    makeToonMat: makeToonMat,
    addInkOutline: addInkOutline,
    addCreaseLines: addCreaseLines,
    addCel: addCel,
    createCelRenderer: createCelRenderer,

    // Textures & Dynamic 3D Screens
    makeCanvasTex: makeCanvasTex,
    createSkyTexture: createSkyTexture,
    createPoleLetterTex: createPoleLetterTex,
    createPlaqueTex: createPlaqueTex,
    createIndustrialWallTex: createIndustrialWallTex,
    createCopperWindTex: createCopperWindTex,
    createShaftStripeTex: createShaftStripeTex,
    createWaterTex: createWaterTex,
    createWaterfallTex: createWaterfallTex,
    createBuildingWindowTex: createBuildingWindowTex,
    createWindowEmissiveTex: createWindowEmissiveTex,
    createHazardFloorTex: createHazardFloorTex,
    createClapboardTex: createClapboardTex,
    createWoodFloorTex: createWoodFloorTex,
    buildDynamicScreenTexture: buildDynamicScreenTexture,

    // Living World & Effects Builders
    buildSkyAndClouds: buildSkyAndClouds,
    buildRollingTerrainAndRiver: buildRollingTerrainAndRiver,
    buildCutawayHouse: buildCutawayHouse,
    buildCitySkyline: buildCitySkyline,
    buildTransmissionSpan: buildTransmissionSpan,
    buildJaggedBoltGroup: buildJaggedBoltGroup,
    buildStarburstFlash: buildStarburstFlash,

    // Camera Spline
    createCameraSpline: createCameraSpline,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = CelStudio3D;
  } else {
    global.CelStudio3D = CelStudio3D;
  }
})(typeof window !== "undefined" ? window : globalThis);
