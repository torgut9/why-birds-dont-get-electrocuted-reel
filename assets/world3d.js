/* ============================================================================
 *  WHY BIRDS DON'T GET ELECTROCUTED ON POWER LINES — 3D Cel-Shaded World
 *  Full-bleed 1080x1920 Three.js world built on CelStudio3D.
 *  100% Deterministic: ZERO Math.random(), ZERO Date.now(), ZERO rAF.
 * ============================================================================ */
(function (global) {
  "use strict";

  const C = global.CelStudio3D;
  const clamp01 = C.clamp01;
  const lerp = C.lerp;
  const smoothstep = C.smoothstep;
  const smootherstep = C.smootherstep;
  const easeOutBack = C.easeOutBack;
  const hash01 = C.hash01;
  const smoothPulse = C.smoothPulse;

  // --------------------------------------------------------------------------
  // 1. Whisper-Locked Camera Spline Keyframes (0.0s .. 102.0s)
  // --------------------------------------------------------------------------
  const CAM_KEYS = [
    // Beat 1: Hook — Calm Bird on 400,000 V Power Line (0.0 .. 8.95s)
    { t: 0.0, pos: [-2.8, 21.5, 8.6], look: [0.0, 21.0, 3.2], fov: 50 },
    { t: 3.1, pos: [2.4, 21.7, 8.8], look: [0.0, 21.0, 3.2], fov: 50 },
    { t: 5.2, pos: [4.8, 22.9, 12.8], look: [1.2, 20.5, 3.2], fov: 54 },
    { t: 8.6, pos: [1.8, 22.0, 10.6], look: [-0.8, 21.1, 3.0], fov: 52 },

    // Beat 2: Physics — Voltage Difference & Equipotential (8.95 .. 30.40s)
    { t: 11.2, pos: [-0.8, 21.8, 12.2], look: [-0.9, 21.5, 2.4], fov: 50 },
    { t: 14.6, pos: [-0.3, 21.2, 10.6], look: [-0.5, 21.1, 2.6], fov: 49 },
    { t: 18.0, pos: [1.0, 21.7, 11.4], look: [-0.8, 21.5, 2.4], fov: 50 },
    { t: 21.5, pos: [-1.4, 21.8, 11.8], look: [-0.9, 21.5, 2.4], fov: 50 },
    { t: 25.0, pos: [1.2, 21.1, 10.8], look: [-0.5, 21.1, 2.6], fov: 50 },
    { t: 29.2, pos: [2.8, 22.0, 12.0], look: [-0.4, 21.4, 2.6], fov: 52 },

    // Beat 3: Danger Version in RED — Eagle at Tower C (30.40 .. 42.80s) — Dramatic Front-3/4 View!
    { t: 31.8, pos: [20.4, 22.8, 16.4], look: [23.2, 22.4, 3.3], fov: 52 },
    { t: 35.0, pos: [21.6, 22.9, 15.6], look: [23.3, 22.5, 3.3], fov: 52 },
    { t: 37.3, pos: [22.8, 23.1, 15.4], look: [23.4, 22.5, 3.3], fov: 52 },
    { t: 40.8, pos: [24.2, 23.3, 16.0], look: [23.4, 22.4, 3.3], fov: 52 },
    { t: 42.6, pos: [26.8, 22.2, 17.6], look: [25.5, 19.5, 6.0], fov: 54 },

    // Beat 4: Why Humans Die — Grounded Human + Metal Ladder (42.80 .. 54.40s)
    { t: 44.6, pos: [48.2, 5.4, 32.4], look: [49.4, 4.1, 17.0], fov: 52 },
    { t: 47.4, pos: [51.8, 4.2, 30.8], look: [49.4, 3.4, 17.0], fov: 51 },
    { t: 50.3, pos: [50.4, 5.8, 32.4], look: [49.3, 4.6, 16.8], fov: 52 },
    { t: 53.2, pos: [46.6, 6.6, 33.4], look: [49.3, 4.5, 16.8], fov: 54 },

    // Beat 5: The Wild Part — Helicopter Live-Line Linemen (54.40 .. 81.20s)
    // Framed wide from 3/4 FRONT-LEFT (-X, +Z) with generous right margin on live 3D helicopter monitor!
    { t: 55.4, pos: [14.0, 25.0, 28.0], look: [-10.0, 21.0, 6.0], fov: 56 },
    { t: 57.6, pos: [-39.4, 23.5, 20.6], look: [-20.5, 21.2, 6.8], fov: 54 },
    { t: 61.5, pos: [-39.0, 23.1, 19.2], look: [-20.4, 21.2, 6.7], fov: 53 },
    { t: 65.4, pos: [-38.4, 22.7, 17.8], look: [-20.4, 21.1, 6.5], fov: 53 },
    { t: 68.7, pos: [-37.8, 22.5, 17.0], look: [-20.5, 21.1, 6.4], fov: 53 },
    { t: 72.4, pos: [-38.2, 22.7, 17.8], look: [-20.4, 21.1, 6.5], fov: 53 },
    { t: 75.5, pos: [-38.8, 22.9, 18.8], look: [-20.4, 21.2, 6.6], fov: 53 },
    { t: 79.8, pos: [-39.6, 23.4, 20.0], look: [-20.6, 21.2, 6.8], fov: 54 },

    // Beat 6: Phone Charger Cheeky Tie-In — Full Interior Room Desk Cutaway (81.20 .. 92.00s)
    { t: 81.4, pos: [-42.0, 14.2, 34.4], look: [-53.5, 5.4, 26.4], fov: 52 },
    { t: 83.2, pos: [-52.6, 4.7, 32.8], look: [-55.4, 3.8, 22.9], fov: 50 },
    { t: 86.4, pos: [-52.8, 4.6, 32.2], look: [-55.4, 3.8, 22.9], fov: 50 },
    { t: 89.6, pos: [-52.9, 4.6, 33.2], look: [-55.0, 3.8, 23.0], fov: 50 },
    { t: 91.6, pos: [-52.4, 4.8, 33.6], look: [-54.8, 3.8, 23.5], fov: 50 },

    // Beat 7: Sunset Finale Zoom-Out (92.00 .. 102.00s) — segDist > 26 clamps Hermite tangent cleanly (zero 91s overshoot!)
    { t: 93.0, pos: [-26.0, 20.4, 29.8], look: [-14.0, 18.8, 21.5], fov: 53 },
    { t: 94.6, pos: [-4.2, 21.8, 11.2], look: [0.0, 20.8, 3.2], fov: 52 },
    { t: 97.6, pos: [-8.5, 23.6, 20.4], look: [4.5, 20.1, 2.0], fov: 56 },
    { t: 102.0, pos: [-14.2, 26.4, 30.2], look: [8.5, 19.0, 0.8], fov: 58 },
  ];

  // Exact hero wire Y between Tower B (-46) and Tower C (+24)
  function mainSpanY(x) {
    const u = clamp01((x - -46) / 70);
    return 21.4 - 3.8 * u * (1 - u);
  }

  function createSunsetSkyTexture() {
    return C.makeCanvasTex(32, 512, function (ctx, w, h) {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0.0, "#1E2559");
      g.addColorStop(0.24, "#6A3B73");
      g.addColorStop(0.42, "#D65A4F");
      g.addColorStop(0.51, "#FF9A44");
      g.addColorStop(0.58, "#FFD678");
      g.addColorStop(0.68, "#A87C68");
      g.addColorStop(1.0, "#3D354B");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
  }

  function createGroundPadTex() {
    return C.makeCanvasTex(512, 512, function (ctx, w, h) {
      ctx.fillStyle = "#8C9DB2";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#FFC42E";
      ctx.lineWidth = 22;
      ctx.strokeRect(18, 18, w - 36, h - 36);
      ctx.strokeStyle = "#141B2D";
      ctx.lineWidth = 6;
      ctx.strokeRect(7, 7, w - 14, h - 14);
      ctx.strokeRect(29, 29, w - 58, h - 58);
      // Ground symbol in center (kept cleanly inward so letters never peek behind bottom UI!)
      ctx.strokeStyle = "#2EA8FF";
      ctx.lineWidth = 14;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(w / 2, 150);
      ctx.lineTo(w / 2, 238);
      ctx.moveTo(w / 2 - 72, 238);
      ctx.lineTo(w / 2 + 72, 238);
      ctx.moveTo(w / 2 - 48, 266);
      ctx.lineTo(w / 2 + 48, 266);
      ctx.moveTo(w / 2 - 24, 294);
      ctx.lineTo(w / 2 + 24, 294);
      ctx.stroke();
      ctx.fillStyle = "#141B2D";
      ctx.font = "900 42px 'Segoe UI', Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("0 V EARTH", w / 2, 360);
    });
  }

  function createPhoneScreenTex() {
    return C.makeCanvasTex(256, 512, function (ctx, w, h) {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#1E3A5F");
      g.addColorStop(1, "#0F1E36");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#22C55E";
      ctx.beginPath();
      ctx.arc(w / 2, 215, 68, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#141B2D";
      ctx.lineWidth = 8;
      ctx.stroke();
      // Lightning bolt
      ctx.fillStyle = "#FFE066";
      ctx.beginPath();
      ctx.moveTo(w / 2 + 8, 165);
      ctx.lineTo(w / 2 - 26, 222);
      ctx.lineTo(w / 2 + 2, 222);
      ctx.lineTo(w / 2 - 12, 268);
      ctx.lineTo(w / 2 + 30, 206);
      ctx.lineTo(w / 2 + 2, 206);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 58px 'Segoe UI', Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("88%", w / 2, 355);
      ctx.fillStyle = "#8ED2FF";
      ctx.font = "800 28px 'Segoe UI', Arial, sans-serif";
      ctx.fillText("CHARGING", w / 2, 405);
    });
  }

  function createOutletFaceTex() {
    return C.makeCanvasTex(512, 512, function (ctx, w, h) {
      ctx.fillStyle = "#F4F6FA";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#141B2D";
      ctx.lineWidth = 18;
      ctx.strokeRect(9, 9, w - 18, h - 18);

      // Recessed inner socket plate
      ctx.fillStyle = "#E2E8F0";
      ctx.beginPath();
      ctx.roundRect(64, 70, w - 128, h - 140, 42);
      ctx.fill();
      ctx.lineWidth = 10;
      ctx.stroke();

      // Left LIVE 120V slot (shorter hot slot, highlighted gold/red)
      ctx.fillStyle = "#141B2D";
      ctx.fillRect(148, 155, 36, 118);
      ctx.strokeStyle = "#FF4B4B";
      ctx.lineWidth = 8;
      ctx.strokeRect(142, 149, 48, 130);

      // Right 0V NEUTRAL slot (taller neutral slot, cyan border)
      ctx.fillStyle = "#141B2D";
      ctx.fillRect(328, 145, 36, 138);
      ctx.strokeStyle = "#2EA8FF";
      ctx.lineWidth = 8;
      ctx.strokeRect(322, 139, 48, 150);

      // Bottom ground U-hole
      ctx.fillStyle = "#141B2D";
      ctx.beginPath();
      ctx.arc(w / 2, 345, 28, Math.PI, 0);
      ctx.lineTo(w / 2 + 28, 378);
      ctx.lineTo(w / 2 - 28, 378);
      ctx.closePath();
      ctx.fill();

      // Crisp upright labels
      ctx.font = "900 34px 'Segoe UI', Arial, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#DC2626";
      ctx.fillText("120V", 166, 126);
      ctx.fillStyle = "#0284C7";
      ctx.fillText("0V", 346, 126);
      ctx.fillStyle = "#334155";
      ctx.font = "900 28px 'Segoe UI', Arial, sans-serif";
      ctx.fillText("GROUND 0V", w / 2, 434);
    });
  }

  // --------------------------------------------------------------------------
  // 2. Main World Initialization
  // --------------------------------------------------------------------------
  function initWorld3D(canvas) {
    const core = C.createCelRenderer(canvas, {
      fov: 52,
      near: 0.35,
      far: 620,
      clearColor: 0x52b2f8,
      fogColor: 0x9bd7ff,
      fogDensity: 0.00072,
    });
    const scene = core.scene;
    const camera = core.camera;
    const renderer = core.renderer;
    const addCel = core.addCel;
    const makeToonMat = core.makeToonMat;

    // ------------------------------------------------------------------------
    // 2A. Sky, Clouds & Sunset Cross-Fade Dome
    // ------------------------------------------------------------------------
    const sky = C.buildSkyAndClouds(scene, {
      radius: 360,
      sunPos: [115, 118, -168],
      sunRadius: 15,
      cloudCount: 15,
    });

    const sunsetDomeMat = new THREE.MeshBasicMaterial({
      map: createSunsetSkyTexture(),
      side: THREE.BackSide,
      fog: false,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const sunsetDome = new THREE.Mesh(new THREE.SphereGeometry(352, 24, 18), sunsetDomeMat);
    scene.add(sunsetDome);

    const sunHaloMat = new THREE.MeshBasicMaterial({
      color: 0xffa63d,
      transparent: true,
      opacity: 0.0,
      fog: false,
      depthWrite: false,
    });
    const sunHalo = new THREE.Mesh(new THREE.SphereGeometry(28, 16, 16), sunHaloMat);
    scene.add(sunHalo);

    // ------------------------------------------------------------------------
    // 2B. Terrain, Winding River, Valley Trees & Distant City Skyline
    // ------------------------------------------------------------------------
    const env = C.buildRollingTerrainAndRiver(scene, {
      flatZones: [
        { x: -72, z: 0, rx: 12, rz: 12 },
        { x: -46, z: 0, rx: 12, rz: 12 },
        { x: 24, z: 0, rx: 14, rz: 14 },
        { x: 78, z: 0, rx: 12, rz: 12 },
        { x: 50, z: 18, rx: 19, rz: 17 },
        { x: -56, z: 26, rx: 17, rz: 16 },
        { x: 94, z: -18, rx: 30, rz: 26 },
      ],
      treeCount: 135,
      isTreeBlocked: function (tx, tz) {
        // Keep transmission corridor & camera lanes totally clear
        if (tz > -14 && tz < 26 && tx > -80 && tx < 85) return true;
        // Keep Human yard clear
        if (Math.hypot(tx - 50, tz - 18) < 22) return true;
        // Keep Desk Pavilion & camera lane clear
        if (Math.hypot(tx + 56, tz - 26) < 22) return true;
        // Keep City Skyline clear
        if (tx > 62 && tx < 126 && tz > -46 && tz < 10) return true;
        // Keep river banks clear
        if (Math.abs(tx - C.buildRollingTerrainAndRiver.length) < 0) return false;
        if (tz > -22 && tz < 88) {
          const u = clamp01((tz + 19) / 85);
          const rx = -4 - 28 * Math.pow(u, 0.72) - Math.sin(u * Math.PI * 2.1) * 5.2;
          if (Math.abs(tx - rx) < 7.5) return true;
        }
        return false;
      },
    });

    const city = C.buildCitySkyline(scene, [94, 0, -18], { withACs: false });

    // ------------------------------------------------------------------------
    // 2C. Monumental 400,000 V High-Voltage Transmission Towers & Lines
    // ------------------------------------------------------------------------
    const hvGroup = new THREE.Group();
    scene.add(hvGroup);

    const towerSteelMat = makeToonMat(0x4b5f7a);
    const towerDarkMat = makeToonMat(0x324156);
    const insCyanMat = makeToonMat(0x38bdf8);
    const insCapMat = makeToonMat(0x64748b);
    const wireCopperMat = makeToonMat(0xd99b26, { emissive: 0x6b4506, emissiveIntensity: 0.22 });
    const wireRearMat = makeToonMat(0x2b364d);

    function build400kVTower(tx, tz, detailed) {
      const ty = Math.max(0, env.terrainHeight(tx, tz));
      const g = new THREE.Group();
      g.position.set(tx, ty, tz);
      hvGroup.add(g);

      // 4 tapered corner legs from base (2.8 wide) to waist (1.3) to top (0.7)
      const legOffsets = [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ];
      for (let i = 0; i < 4; i++) {
        const sx = legOffsets[i][0];
        const sz = legOffsets[i][1];
        const pBot = new THREE.Vector3(sx * 2.7, 0, sz * 2.7);
        const pMid = new THREE.Vector3(sx * 1.45, 13.5, sz * 1.45);
        const pTop = new THREE.Vector3(sx * 0.85, 25.0, sz * 0.85);
        const pPeak = new THREE.Vector3(0, 29.0, 0);

        [
          [pBot, pMid, 0.24],
          [pMid, pTop, 0.19],
          [pTop, pPeak, 0.14],
        ].forEach(function (seg) {
          const dir = new THREE.Vector3().subVectors(seg[1], seg[0]);
          const len = dir.length();
          const m = new THREE.Mesh(new THREE.CylinderGeometry(seg[2] * 0.88, seg[2], len, 6), towerSteelMat);
          m.position.copy(seg[0]).add(seg[1]).multiplyScalar(0.5);
          m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
          C.addInkOutline(m, 0.05);
          g.add(m);
        });
      }

      // Horizontal truss collars + X-braces
      const levels = [4.0, 8.5, 13.5, 18.5, 23.6];
      levels.forEach(function (hy, idx) {
        const hw = lerp(2.3, 0.9, idx / 4);
        addCel(g, new THREE.BoxGeometry(hw * 2.05, 0.26, hw * 2.05), towerDarkMat, {
          pos: [0, hy, 0],
          edges: 28,
        });
      });

      // Upper 400 kV cross-arm (spans z = -4.2 .. +4.2 at y = 24.1)
      addCel(g, new THREE.BoxGeometry(0.9, 0.72, 8.8), towerSteelMat, { pos: [0, 24.1, 0], hull: 0.07 });
      // Diagonal cross-arm support struts (especially prominent on Eagle Tower C!)
      [-1, 1].forEach(function (sz) {
        const strutA = new THREE.Vector3(0, 21.8, sz * 1.0);
        const strutB = new THREE.Vector3(0, 23.85, sz * 3.6);
        const dir = new THREE.Vector3().subVectors(strutB, strutA);
        const m = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, dir.length(), 6), towerSteelMat);
        m.position.copy(strutA).add(strutB).multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
        C.addInkOutline(m, 0.05);
        g.add(m);
      });

      // Lower cross-arm at y = 18.5
      addCel(g, new THREE.BoxGeometry(0.7, 0.52, 6.8), towerSteelMat, { pos: [0, 18.5, 0], hull: 0.06 });

      // Ceramic Disc Insulator Strings hanging from y=23.9 down to y=21.4 at z = -3.2, 0, +3.2
      [-3.2, 0.0, 3.2].forEach(function (iz) {
        const discCount = detailed ? 7 : 5;
        for (let d = 0; d < discCount; d++) {
          const dy = 23.6 - (d / (discCount - 1)) * 2.0;
          addCel(g, new THREE.CylinderGeometry(0.32, 0.36, 0.16, 10), insCyanMat, {
            pos: [0, dy, iz],
            hull: 0.04,
            edges: false,
          });
        }
        addCel(g, new THREE.CylinderGeometry(0.11, 0.11, 2.5, 6), insCapMat, {
          pos: [0, 22.6, iz],
          edges: false,
        });
        // Wire suspension clamp at bottom of insulator string (y = 21.4)
        addCel(g, new THREE.BoxGeometry(0.55, 0.32, 0.32), towerDarkMat, {
          pos: [0, 21.4, iz],
          hull: 0.04,
        });
      });

      return g;
    }

    const towerXs = [-72, -46, 24, 78];
    const towerGroups = towerXs.map(function (tx) {
      return build400kVTower(tx, 0, tx === 24);
    });

    // Build sagging 400 kV wires across all 3 spans and 3 phases (z = +3.2 hero, 0.0, -3.2)
    const heroCurves = [];
    const powerOrbs = [];
    const orbGeo = new THREE.SphereGeometry(0.28, 10, 10);
    const orbMat = new THREE.MeshBasicMaterial({ color: 0xffd83b });
    const orbHaloMat = new THREE.MeshBasicMaterial({ color: 0xffe97d, transparent: true, opacity: 0.42 });

    for (let s = 0; s < towerXs.length - 1; s++) {
      const x0 = towerXs[s];
      const x1 = towerXs[s + 1];
      const sag = s === 1 ? 1.9 : 1.5;
      [-3.2, 0.0, 3.2].forEach(function (pz) {
        const p0 = new THREE.Vector3(x0, 21.4, pz);
        const p1 = new THREE.Vector3(x1, 21.4, pz);
        const mid = p0.clone().lerp(p1, 0.5);
        mid.y -= sag;
        const curve = new THREE.QuadraticBezierCurve3(p0, mid, p1);
        const isFront = pz > 1.0;
        const rad = isFront && s === 1 ? 0.135 : 0.09;
        const tube = new THREE.Mesh(
          new THREE.TubeGeometry(curve, isFront && s === 1 ? 56 : 24, rad, 8, false),
          isFront ? wireCopperMat : wireRearMat
        );
        if (isFront && s === 1) C.addInkOutline(tube, 0.035);
        hvGroup.add(tube);
        if (isFront && s === 1) heroCurves.push(curve);

        const orbCount = isFront && s === 1 ? 12 : 4;
        for (let k = 0; k < orbCount; k++) {
          const og = new THREE.Group();
          og.add(new THREE.Mesh(orbGeo, orbMat));
          const hm = new THREE.Mesh(new THREE.SphereGeometry(0.46, 8, 8), orbHaloMat);
          og.add(hm);
          hvGroup.add(og);
          powerOrbs.push({
            g: og,
            curve: curve,
            offset: (k + (pz + 3.2) * 0.1) / orbCount,
            isMainHero: isFront && s === 1,
          });
        }
      });

      // Overhead static ground wire from peak to peak
      const g0 = new THREE.Vector3(x0, 29.0, 0);
      const g1 = new THREE.Vector3(x1, 29.0, 0);
      const gm = g0.clone().lerp(g1, 0.5);
      gm.y -= 1.2;
      hvGroup.add(
        new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(g0, gm, g1), 16, 0.05, 5, false),
          wireRearMat
        )
      );
    }

    // Subtle crackling blue corona rings strictly near Tower B & Tower C insulators (never cutting under hero bird!)
    const coronaRings = [];
    const coronaMat = new THREE.MeshBasicMaterial({ color: 0x5ce1ff, transparent: true, opacity: 0.72 });
    [
      [-45.3, 21.4, 3.2],
      [23.3, 21.4, 3.2],
    ].forEach(function (cp, idx) {
      const cr = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 6, 16), coronaMat);
      cr.position.set(cp[0], cp[1], cp[2]);
      cr.rotation.y = Math.PI / 2;
      hvGroup.add(cr);
      coronaRings.push({ mesh: cr, phase: idx * 2.1, isBirdWire: false });
    });

    // ------------------------------------------------------------------------
    // 2D. HERO 1 — Calm Cel-Shaded Bluebird on the 400 kV Wire (x=0, z=3.2)
    // ------------------------------------------------------------------------
    const birdY = mainSpanY(0.0);
    const birdGroup = new THREE.Group();
    birdGroup.position.set(0.0, birdY, 3.2);
    scene.add(birdGroup);

    const birdBlueMat = makeToonMat(0x2892f0);
    const birdNavyMat = makeToonMat(0x1b3763);
    const birdChestMat = makeToonMat(0xffe4b3);
    const birdBeakMat = makeToonMat(0xff9224);
    const birdEyeMat = new THREE.MeshBasicMaterial({ color: 0x101726 });
    const birdSpecMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // Feet & claws gripping the exact copper wire
    [-0.25, 0.25].forEach(function (fx) {
      addCel(birdGroup, new THREE.CylinderGeometry(0.055, 0.055, 0.42, 6), birdBeakMat, {
        pos: [fx, 0.22, 0],
        hull: 0.025,
        edges: false,
      });
      // Front & rear gripping toes wrapped around wire
      addCel(birdGroup, new THREE.TorusGeometry(0.16, 0.045, 6, 10, Math.PI * 1.45), birdBeakMat, {
        pos: [fx, 0.0, 0],
        rot: [0, Math.PI / 2, -0.35],
        edges: false,
      });
    });

    // Bird Body (pivots gently with breeze/bob)
    const birdBodyPivot = new THREE.Group();
    birdBodyPivot.position.set(0, 0.44, 0);
    birdGroup.add(birdBodyPivot);

    // Plump oval torso
    const torsoGeo = new THREE.SphereGeometry(0.56, 16, 14);
    torsoGeo.scale(1.18, 0.92, 0.94);
    addCel(birdBodyPivot, torsoGeo, birdBlueMat, { pos: [0, 0.45, 0], hull: 0.05, edges: false });
    // Warm cream chest belly
    const chestGeo = new THREE.SphereGeometry(0.47, 14, 12);
    chestGeo.scale(0.95, 0.85, 0.88);
    addCel(birdBodyPivot, chestGeo, birdChestMat, { pos: [0.22, 0.34, 0.14], edges: false });

    // Folded wings on sides
    const birdLeftWing = addCel(birdBodyPivot, new THREE.SphereGeometry(0.42, 12, 10), birdNavyMat, {
      pos: [-0.14, 0.46, 0.42],
      scale: [1.35, 0.62, 0.32],
      rot: [0.1, 0.12, -0.18],
      hull: 0.04,
      edges: false,
    });
    const birdRightWing = addCel(birdBodyPivot, new THREE.SphereGeometry(0.42, 12, 10), birdNavyMat, {
      pos: [-0.14, 0.46, -0.42],
      scale: [1.35, 0.62, 0.32],
      rot: [-0.1, -0.12, -0.18],
      hull: 0.04,
      edges: false,
    });

    // Tail feathers (ruffle in wind)
    const birdTail = new THREE.Group();
    birdTail.position.set(-0.62, 0.35, 0);
    birdBodyPivot.add(birdTail);
    addCel(birdTail, new THREE.BoxGeometry(0.82, 0.09, 0.34), birdNavyMat, {
      pos: [-0.36, -0.05, 0],
      rot: [0, 0, 0.25],
      hull: 0.035,
    });
    addCel(birdTail, new THREE.BoxGeometry(0.74, 0.08, 0.24), birdBlueMat, {
      pos: [-0.32, 0.03, 0],
      rot: [0, 0, 0.32],
      edges: false,
    });

    // Bird Head (curious tilt + blinking eyes + ruffling crest!)
    const birdHead = new THREE.Group();
    birdHead.position.set(0.48, 0.86, 0);
    birdBodyPivot.add(birdHead);
    addCel(birdHead, new THREE.SphereGeometry(0.39, 14, 12), birdBlueMat, { hull: 0.045, edges: false });
    // Crest feathers
    const birdCrest = new THREE.Group();
    birdCrest.position.set(-0.08, 0.34, 0);
    birdHead.add(birdCrest);
    addCel(birdCrest, new THREE.ConeGeometry(0.11, 0.36, 6), birdNavyMat, {
      pos: [-0.04, 0.14, 0],
      rot: [0, 0, 0.55],
      edges: false,
    });
    addCel(birdCrest, new THREE.ConeGeometry(0.09, 0.28, 6), birdBlueMat, {
      pos: [-0.14, 0.08, 0],
      rot: [0, 0, 0.85],
      edges: false,
    });
    // Beak
    addCel(birdHead, new THREE.ConeGeometry(0.13, 0.38, 7), birdBeakMat, {
      pos: [0.46, -0.03, 0],
      rot: [0, 0, -Math.PI / 2],
      hull: 0.03,
      edges: false,
    });
    // Eyes & Eyelids
    const birdEyelids = [];
    [0.24, -0.24].forEach(function (ez) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 8), birdEyeMat);
      eye.position.set(0.24, 0.09, ez);
      birdHead.add(eye);
      const spec = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), birdSpecMat);
      spec.position.set(0.30, 0.12, ez + (ez > 0 ? 0.03 : -0.03));
      birdHead.add(spec);
      const lid = new THREE.Mesh(new THREE.SphereGeometry(0.094, 8, 8), birdBlueMat);
      lid.position.set(0.24, 0.09, ez);
      lid.scale.set(1, 0.01, 1);
      birdHead.add(lid);
      birdEyelids.push(lid);
    });

    // Equipotential Golden Aura + Dual-Foot 400kV Rings + Bypass Current Arrows
    const footRingsMat = new THREE.MeshBasicMaterial({ color: 0xffd43b, transparent: true, opacity: 0.0 });
    const footRings = [-0.25, 0.25].map(function (fx) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.05, 8, 18), footRingsMat);
      r.position.set(fx, 0.02, 0);
      r.rotation.y = Math.PI / 2;
      birdGroup.add(r);
      return r;
    });

    const birdAuraMat = new THREE.MeshBasicMaterial({
      color: 0xffd84a,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const birdAura = new THREE.Mesh(new THREE.SphereGeometry(1.18, 16, 14), birdAuraMat);
    birdAura.position.set(0.05, 1.0, 0);
    birdAura.scale.set(1.15, 0.96, 0.85);
    birdGroup.add(birdAura);

    // Golden bypass arrows flowing straight along wire under the bird's feet
    const bypassArrows = [];
    const bypassMat = new THREE.MeshBasicMaterial({ color: 0xffe042, transparent: true, opacity: 0.0 });
    for (let i = 0; i < 6; i++) {
      const ag = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 6), bypassMat);
      shaft.rotation.z = -Math.PI / 2;
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.28, 7), bypassMat);
      head.rotation.z = -Math.PI / 2;
      head.position.x = 0.30;
      ag.add(shaft, head);
      birdGroup.add(ag);
      bypassArrows.push({ g: ag, offset: i / 6 });
    }

    // Live 3D Equipotential Monitor Plaque cleanly framed beside the Hero Bird (visible Beat 2: 9.2..30.2s)
    const birdScreen = C.buildDynamicScreenTexture(384, 384);
    const birdPlaqueGroup = new THREE.Group();
    birdPlaqueGroup.position.set(-1.72, birdY + 2.25, 1.55);
    scene.add(birdPlaqueGroup);
    addCel(birdPlaqueGroup, new THREE.BoxGeometry(2.18, 2.18, 0.24), makeToonMat(0x23324a), { hull: 0.06 });
    const birdScreenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.94, 1.94),
      new THREE.MeshBasicMaterial({ map: birdScreen.texture })
    );
    birdScreenMesh.position.z = 0.135;
    birdPlaqueGroup.add(birdScreenMesh);

    // ------------------------------------------------------------------------
    // 2E. HERO 2 — Articulated Eagle at Tower C (x=21.55, z=3.2) — RED DANGER
    // Front-3/4 facing +Z toward camera, curved feathered wings (NO T-pose planks!)
    // ------------------------------------------------------------------------
    const eagleX = 21.55;
    const eagleY = mainSpanY(eagleX);
    const eagleGroup = new THREE.Group();
    eagleGroup.position.set(eagleX, eagleY, 3.2);
    eagleGroup.rotation.y = 0.16;
    scene.add(eagleGroup);

    const eagleBrownMat = makeToonMat(0x6e4324);
    const eagleDarkMat = makeToonMat(0x4a2c16);
    const eagleGoldTipMat = makeToonMat(0xc88a32);
    const eagleWhiteMat = makeToonMat(0xf4f7fb);
    const eagleGoldMat = makeToonMat(0xffb824);

    // Eagle talons gripping wire
    [-0.32, 0.32].forEach(function (fx) {
      addCel(eagleGroup, new THREE.CylinderGeometry(0.085, 0.075, 0.56, 7), eagleGoldMat, {
        pos: [fx, 0.28, 0],
        hull: 0.03,
        edges: false,
      });
      addCel(eagleGroup, new THREE.TorusGeometry(0.18, 0.05, 6, 10, Math.PI * 1.4), eagleGoldMat, {
        pos: [fx, 0.0, 0],
        rot: [0, Math.PI / 2, -0.35],
        edges: false,
      });
    });

    const eagleBody = new THREE.Group();
    eagleBody.position.set(0, 0.55, 0);
    eagleGroup.add(eagleBody);

    // Large stout eagle torso + layered chest plumage facing camera (+Z)
    const eTorsoGeo = new THREE.SphereGeometry(0.74, 16, 14);
    eTorsoGeo.scale(0.95, 1.24, 0.88);
    addCel(eagleBody, eTorsoGeo, eagleBrownMat, { pos: [0, 0.72, 0], hull: 0.06, edges: false });
    const eChestGeo = new THREE.SphereGeometry(0.54, 14, 12);
    eChestGeo.scale(0.86, 1.08, 0.62);
    addCel(eagleBody, eChestGeo, eagleDarkMat, { pos: [0.02, 0.68, 0.34], edges: false });

    // White eagle head + fierce hooked golden beak + brow facing 3/4 front-right toward camera & tower!
    const eagleHead = new THREE.Group();
    eagleHead.position.set(0.04, 1.64, 0.14);
    eagleBody.add(eagleHead);
    addCel(eagleHead, new THREE.SphereGeometry(0.46, 16, 14), eagleWhiteMat, { hull: 0.05, edges: false });
    // White neck ruff feathers
    addCel(eagleHead, new THREE.ConeGeometry(0.48, 0.44, 10), eagleWhiteMat, {
      pos: [0, -0.28, 0],
      hull: 0.04,
      edges: false,
    });
    // Hooked golden beak pointing cleanly front-right (+X, +Z)
    addCel(eagleHead, new THREE.ConeGeometry(0.17, 0.54, 8), eagleGoldMat, {
      pos: [0.22, -0.05, 0.44],
      rot: [Math.PI / 2.05, 0, -0.38],
      hull: 0.035,
      edges: false,
    });
    // Fierce front-facing eyes + brow ridges
    [-0.18, 0.24].forEach(function (ex) {
      const ee = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), birdEyeMat);
      ee.position.set(ex, 0.09, 0.38);
      eagleHead.add(ee);
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), birdSpecMat);
      sp.position.set(ex + 0.02, 0.11, 0.44);
      eagleHead.add(sp);
    });

    // White tail fan behind
    addCel(eagleBody, new THREE.BoxGeometry(0.82, 0.14, 0.92), eagleWhiteMat, {
      pos: [-0.20, 0.05, -0.58],
      rot: [0.55, 0.12, 0.08],
      hull: 0.04,
    });

    // Helper: curved, tapered feathered wing segment (organic airfoil silhouette, ZERO straight plank!)
    function addCurvedFeatheredWing(parent, signX, isRight) {
      // Rounded feathered shoulder covert
      const shoulderGeo = new THREE.SphereGeometry(0.42, 12, 10);
      shoulderGeo.scale(1.65, 0.58, 0.72);
      addCel(parent, shoulderGeo, eagleBrownMat, {
        pos: [signX * 0.55, 0.06, -0.02],
        rot: [0, 0, signX * -0.14],
        hull: 0.045,
        edges: false,
      });
      // Arched secondary feather row
      for (let k = 0; k < 4; k++) {
        const fx = signX * (0.34 + k * 0.26);
        const fz = -0.10 - k * 0.02;
        addCel(parent, new THREE.ConeGeometry(0.14, 0.52, 6), k % 2 === 0 ? eagleDarkMat : eagleBrownMat, {
          pos: [fx, -0.18, fz],
          rot: [0.22, 0, signX * -0.25],
          edges: false,
        });
      }
      if (!isRight) {
        const outerGeo = new THREE.SphereGeometry(0.32, 10, 8);
        outerGeo.scale(1.75, 0.42, 0.62);
        addCel(parent, outerGeo, eagleDarkMat, {
          pos: [signX * 1.38, -0.12, -0.05],
          rot: [0, 0, signX * -0.26],
          hull: 0.035,
          edges: false,
        });
        [-0.12, 0.0, 0.12].forEach(function (fz, fi) {
          addCel(parent, new THREE.ConeGeometry(0.095, 0.56 - fi * 0.05, 5), eagleDarkMat, {
            pos: [signX * 1.98, -0.24 + fi * 0.03, fz],
            rot: [0, 0, signX * (-Math.PI / 2 - 0.22)],
            edges: false,
          });
        });
      }
    }

    // Left Wing (folds naturally down along torso when perched — never a T-pose!)
    const eagleLeftWing = new THREE.Group();
    eagleLeftWing.position.set(-0.56, 1.15, 0.02);
    eagleBody.add(eagleLeftWing);
    addCurvedFeatheredWing(eagleLeftWing, -1, false);

    // Right Articulated Wing (naturally folded down when perched; sweeps gracefully UP & OUT to grounded steel cross-arm!)
    const eagleRightInner = new THREE.Group();
    eagleRightInner.position.set(0.56, 1.15, 0.02);
    eagleBody.add(eagleRightInner);
    addCurvedFeatheredWing(eagleRightInner, 1, true);

    const eagleRightOuter = new THREE.Group();
    eagleRightOuter.position.set(1.16, -0.06, -0.03);
    eagleRightInner.add(eagleRightOuter);
    const outerWingGeo = new THREE.SphereGeometry(0.32, 12, 10);
    outerWingGeo.scale(1.82, 0.40, 0.65);
    addCel(eagleRightOuter, outerWingGeo, eagleDarkMat, {
      pos: [0.46, 0.02, 0],
      rot: [0, 0, -0.08],
      hull: 0.04,
      edges: false,
    });
    // Fanned tapered primary feather tips (dark brown + gold highlights) reaching cleanly to steel cross-arm!
    [-0.18, -0.06, 0.06, 0.18].forEach(function (fz, fi) {
      addCel(eagleRightOuter, new THREE.ConeGeometry(0.105, 0.72 - Math.abs(fi - 1.5) * 0.08, 6), fi === 1 ? eagleGoldTipMat : eagleDarkMat, {
        pos: [1.14, 0.06 - fi * 0.05, fz],
        rot: [0, 0, -Math.PI / 2 + 0.14 - fi * 0.08],
        hull: 0.025,
        edges: false,
      });
    });
    // Tip marker for dynamic pin tracking
    const eagleWingTipObj = new THREE.Object3D();
    eagleWingTipObj.position.set(1.40, 0.02, 0);
    eagleRightOuter.add(eagleWingTipObj);

    // Eagle Fault Flash + Jagged Red/Gold Lightning Bolts bridging wire -> eagle -> GROUNDED STEEL CROSS-ARM (y=23.95, ABOVE insulators!)
    const eagleFlash = C.buildStarburstFlash({ boltCount: 12, sparkCount: 22 });
    eagleFlash.group.position.set(23.95, 23.95, 3.2);
    eagleFlash.group.scale.setScalar(0.75);
    scene.add(eagleFlash.group);

    const eagleBridgeGroup = new THREE.Group();
    scene.add(eagleBridgeGroup);
    const boltRedMat = new THREE.MeshBasicMaterial({ color: 0xff3838 });
    const boltYellowMat = new THREE.MeshBasicMaterial({ color: 0xffe042 });
    const boltWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const eagleBoltPaths = [
      [
        new THREE.Vector3(eagleX, eagleY, 3.2),
        new THREE.Vector3(eagleX + 0.35, eagleY + 1.05, 3.45),
        new THREE.Vector3(eagleX + 1.10, eagleY + 1.85, 3.05),
        new THREE.Vector3(eagleX + 1.80, eagleY + 2.35, 3.40),
        new THREE.Vector3(23.95, 23.95, 3.2),
      ],
      [
        new THREE.Vector3(23.95, 23.95, 3.2),
        new THREE.Vector3(24.25, 22.8, 2.3),
        new THREE.Vector3(23.75, 21.0, 1.6),
        new THREE.Vector3(24.25, 18.8, 1.3),
        new THREE.Vector3(23.9, 16.0, 1.2),
      ],
    ];
    eagleBridgeGroup.add(C.buildJaggedBoltGroup(eagleBoltPaths[0], 0.14, boltRedMat));
    eagleBridgeGroup.add(C.buildJaggedBoltGroup(eagleBoltPaths[0], 0.07, boltWhiteMat));
    eagleBridgeGroup.add(C.buildJaggedBoltGroup(eagleBoltPaths[1], 0.12, boltYellowMat));
    eagleBridgeGroup.visible = false;

    const eagleRedAuraMat = new THREE.MeshBasicMaterial({
      color: 0xff3030,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const eagleRedAura = new THREE.Mesh(new THREE.SphereGeometry(1.55, 14, 12), eagleRedAuraMat);
    eagleRedAura.position.set(0.3, 1.35, 0);
    eagleGroup.add(eagleRedAura);

    // Live 3D Tower C Telemetry Screen mounted IN FRONT of the entire tower cross-arm (z=4.85 > 4.40!)
    // Middle-right screen position (y=22.15) -> 500+ px BELOW top HUD pills, ZERO truss/box occlusion!
    const towerScreen = C.buildDynamicScreenTexture(384, 384);
    const towerPlaque = new THREE.Group();
    towerPlaque.position.set(25.15, 22.15, 4.85);
    towerPlaque.rotation.y = -0.14;
    scene.add(towerPlaque);
    // Clean steel rear mounting strut connecting back to tower cross-arm (strictly BEHIND screen!)
    addCel(towerPlaque, new THREE.CylinderGeometry(0.08, 0.08, 1.4, 6), towerDarkMat, {
      pos: [-0.45, 0.45, -0.78],
      rot: [Math.PI / 2, 0, -0.35],
      edges: false,
    });
    addCel(towerPlaque, new THREE.BoxGeometry(2.06, 2.06, 0.22), makeToonMat(0x23324a), { hull: 0.06 });
    const towerScreenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.86, 1.86),
      new THREE.MeshBasicMaterial({ map: towerScreen.texture })
    );
    towerScreenMesh.position.z = 0.125;
    towerPlaque.add(towerScreenMesh);

    // ------------------------------------------------------------------------
    // 2F. HERO 3 — Grounded Human + Metal Ladder Pad (x=50, y=0, z=18)
    // ------------------------------------------------------------------------
    const humanZone = new THREE.Group();
    humanZone.position.set(50, 0, 18);
    scene.add(humanZone);

    // Concrete ground pad with 0V EARTH graphic
    addCel(humanZone, new THREE.BoxGeometry(16, 0.35, 13), makeToonMat(0xffffff, { map: createGroundPadTex() }), {
      pos: [0, 0.17, 0],
    });

    // Twin substation feeder poles supporting sagging 400 kV tap line right at z = -1.5 (world z = 16.5)
    [-9.5, 9.5].forEach(function (px) {
      addCel(humanZone, new THREE.CylinderGeometry(0.28, 0.38, 10.6, 8), towerSteelMat, {
        pos: [px, 5.3, -1.5],
        hull: 0.06,
      });
      addCel(humanZone, new THREE.BoxGeometry(1.8, 0.34, 0.42), towerDarkMat, {
        pos: [px, 9.8, -1.5],
        hull: 0.05,
      });
      // Ceramic insulator hanging down
      addCel(humanZone, new THREE.CylinderGeometry(0.24, 0.26, 1.15, 8), insCyanMat, {
        pos: [px, 9.1, -1.5],
        hull: 0.04,
      });
    });

    const lowWireCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-9.5, 8.55, -1.5),
      new THREE.Vector3(0.0, 7.25, -1.5),
      new THREE.Vector3(9.5, 8.55, -1.5)
    );
    const lowWireMesh = new THREE.Mesh(new THREE.TubeGeometry(lowWireCurve, 32, 0.12, 8, false), wireCopperMat);
    C.addInkOutline(lowWireMesh, 0.035);
    humanZone.add(lowWireMesh);

    // Overhead feeder line connecting Tower C (24, 21.4, 3.2) cleanly down to pole (-9.5 -> world 40.5, 8.55, 16.5)
    const tapCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(24, 21.4, 3.2),
      new THREE.Vector3(32.5, 13.6, 10.2),
      new THREE.Vector3(40.5, 8.55, 16.5)
    );
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(tapCurve, 22, 0.09, 6, false), wireCopperMat));

    // Low wire racing golden power orbs
    const lowOrbs = [];
    for (let i = 0; i < 6; i++) {
      const om = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), orbMat);
      humanZone.add(om);
      lowOrbs.push({ mesh: om, offset: i / 6 });
    }

    // Glowing Cyan 0 V EARTH GROUND Concentric Rings under boots
    const groundRingMats = [];
    const groundRings = [1.05, 1.65, 2.25].map(function (rad) {
      const m = new THREE.MeshBasicMaterial({ color: 0x2ea8ff, transparent: true, opacity: 0.85 });
      groundRingMats.push(m);
      const r = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.085, 8, 28), m);
      r.rotation.x = Math.PI / 2;
      r.position.set(0, 0.39, -0.4);
      humanZone.add(r);
      return r;
    });

    // Stylized Cel-Shaded Human Worker angled in crisp 3/4 view (~32 deg) gripping both ladder rails!
    const workerRig = new THREE.Group();
    workerRig.position.set(0, 0, -0.4);
    workerRig.rotation.y = 0.52;
    humanZone.add(workerRig);

    const humanGroup = new THREE.Group();
    humanGroup.position.set(0, 0.35, 0);
    workerRig.add(humanGroup);

    const bootMat = makeToonMat(0x3a2a1e);
    const pantsMat = makeToonMat(0x2c3c54);
    const jacketMat = makeToonMat(0x208ce0);
    const skinMat = makeToonMat(0xf4c298);
    const helmetMat = makeToonMat(0xffc42e);

    // Legs & Boots
    [-0.28, 0.28].forEach(function (lx) {
      addCel(humanGroup, new THREE.BoxGeometry(0.36, 0.26, 0.56), bootMat, {
        pos: [lx, 0.13, -0.06],
        hull: 0.04,
      });
      addCel(humanGroup, new THREE.CylinderGeometry(0.18, 0.17, 1.35, 8), pantsMat, {
        pos: [lx, 0.92, 0],
        hull: 0.045,
        edges: false,
      });
    });
    // Torso
    addCel(humanGroup, new THREE.BoxGeometry(1.02, 1.32, 0.56), jacketMat, {
      pos: [0, 2.24, 0],
      hull: 0.06,
    });
    // High-vis vest stripes
    addCel(humanGroup, new THREE.BoxGeometry(1.06, 0.16, 0.59), helmetMat, { pos: [0, 2.02, 0], edges: false });
    addCel(humanGroup, new THREE.BoxGeometry(1.06, 0.16, 0.59), helmetMat, { pos: [0, 2.46, 0], edges: false });
    // Head & Yellow Hard Hat (angled slightly upward looking toward live wire)
    addCel(humanGroup, new THREE.SphereGeometry(0.38, 12, 10), skinMat, {
      pos: [0, 3.30, 0],
      hull: 0.045,
      edges: false,
    });
    addCel(humanGroup, new THREE.SphereGeometry(0.43, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), helmetMat, {
      pos: [0, 3.36, 0],
      hull: 0.045,
      edges: false,
    });
    addCel(humanGroup, new THREE.CylinderGeometry(0.48, 0.48, 0.08, 14), helmetMat, {
      pos: [0, 3.34, -0.06],
      edges: false,
    });
    // Forward-Reaching Arms physically gripping both aluminum ladder rails!
    const humanArms = new THREE.Group();
    humanArms.position.set(0, 2.66, -0.05);
    humanGroup.add(humanArms);
    [-0.56, 0.56].forEach(function (ax) {
      addCel(humanArms, new THREE.CylinderGeometry(0.14, 0.13, 1.08, 8), jacketMat, {
        pos: [ax * 0.72, 0.12, -0.44],
        rot: [1.18, 0, ax > 0 ? 0.28 : -0.28],
        hull: 0.04,
        edges: false,
      });
      // Gloved hands wrapped around ladder rails
      addCel(humanArms, new THREE.SphereGeometry(0.14, 8, 8), helmetMat, {
        pos: [ax * 0.56, 0.34, -0.84],
        edges: false,
      });
    });

    // Articulated Aluminum Metal Ladder centered cleanly in worker's 3/4 gripping hands!
    const ladderPivot = new THREE.Group();
    ladderPivot.position.set(0.0, 0.42, -0.88);
    workerRig.add(ladderPivot);
    const ladderMat = makeToonMat(0xd5e2f0);
    [-0.34, 0.34].forEach(function (rx) {
      addCel(ladderPivot, new THREE.BoxGeometry(0.12, 7.65, 0.14), ladderMat, {
        pos: [rx, 3.82, 0],
        hull: 0.035,
      });
    });
    for (let r = 0; r < 11; r++) {
      addCel(ladderPivot, new THREE.CylinderGeometry(0.045, 0.045, 0.66, 6), ladderMat, {
        pos: [0, 0.65 + r * 0.64, 0],
        rot: [0, 0, Math.PI / 2],
        edges: false,
      });
    }

    // Human Bridge Fault Flash + Jagged Red Surge Bolts + Downward Surge Chevrons
    const humanFlash = C.buildStarburstFlash({ boltCount: 14, sparkCount: 24 });
    humanFlash.group.position.set(-0.62, 7.9, -1.5);
    humanFlash.group.scale.setScalar(0.85);
    humanZone.add(humanFlash.group);

    const humanSurgeGroup = new THREE.Group();
    humanZone.add(humanSurgeGroup);
    const humanBoltPath = [
      new THREE.Vector3(-0.62, 7.9, -1.5),
      new THREE.Vector3(-0.36, 6.2, -1.22),
      new THREE.Vector3(-0.22, 4.6, -0.95),
      new THREE.Vector3(-0.06, 3.0, -0.45),
      new THREE.Vector3(-0.16, 1.6, -0.38),
      new THREE.Vector3(0.04, 0.42, -0.4),
    ];
    humanSurgeGroup.add(C.buildJaggedBoltGroup(humanBoltPath, 0.16, boltRedMat));
    humanSurgeGroup.add(C.buildJaggedBoltGroup(humanBoltPath, 0.08, boltWhiteMat));
    humanSurgeGroup.visible = false;

    const humanRedAuraMat = new THREE.MeshBasicMaterial({
      color: 0xff3232,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const humanRedAura = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 3.8, 14), humanRedAuraMat);
    humanRedAura.position.set(0, 2.0, 0);
    humanGroup.add(humanRedAura);

    // Live 3D Substation Ground Meter Post framed cleanly next to worker (never cropped on left!)
    const humanScreen = C.buildDynamicScreenTexture(384, 384);
    const humanMeterPost = new THREE.Group();
    humanMeterPost.position.set(-2.65, 0.35, -1.65);
    humanMeterPost.rotation.y = 0.18;
    humanZone.add(humanMeterPost);
    addCel(humanMeterPost, new THREE.CylinderGeometry(0.14, 0.16, 2.5, 8), towerDarkMat, {
      pos: [0, 1.25, 0],
      hull: 0.04,
    });
    addCel(humanMeterPost, new THREE.BoxGeometry(2.25, 2.25, 0.26), makeToonMat(0x23324a), {
      pos: [0, 3.45, 0],
      hull: 0.06,
    });
    const humanScreenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.02, 2.02),
      new THREE.MeshBasicMaterial({ map: humanScreen.texture })
    );
    humanScreenMesh.position.set(0, 3.45, 0.145);
    humanMeterPost.add(humanScreenMesh);

    // ------------------------------------------------------------------------
    // 2G. HERO 4 — Utility Helicopter + Silver Faraday Lineman (x=-20.5, z=+8.9)
    // Positioned at crisp 3/4 view from (-X, +Z) so lineman, wand, blue arcs,
    // live 400kV wire, AND fuselage voltage meter are ALL 100% unobstructed!
    // ------------------------------------------------------------------------
    const heliWireY = mainSpanY(-24.0);
    const heliGroup = new THREE.Group();
    heliGroup.position.set(-20.2, heliWireY + 0.35, 8.9);
    scene.add(heliGroup);

    const heliYellowMat = makeToonMat(0xffc42e);
    const heliNavyMat = makeToonMat(0x1f385c);
    const heliGlassMat = makeToonMat(0x46b8f5, {
      emissive: 0x165e96,
      emissiveIntensity: 0.20,
      transparent: true,
      opacity: 0.78,
    });
    const heliMetalMat = makeToonMat(0x94a3b8);
    const mullionInkMat = new THREE.MeshBasicMaterial({ color: 0x141b2d });

    // Main Fuselage Cabin
    addCel(heliGroup, new THREE.BoxGeometry(5.6, 2.45, 2.75), heliYellowMat, { pos: [0, 0.55, 0], hull: 0.09 });
    // Navy lower belly stripe
    addCel(heliGroup, new THREE.BoxGeometry(5.7, 0.72, 2.82), heliNavyMat, { pos: [0, -0.35, 0], hull: 0.06 });
    // Smooth Rounded Cockpit Canopy + Pilot Silhouette Inside + Crisp Dark-Ink Frame Mullions!
    const noseGeo = new THREE.SphereGeometry(1.42, 24, 18);
    noseGeo.scale(1.35, 0.88, 0.96);
    addCel(heliGroup, noseGeo, heliGlassMat, { pos: [-2.85, 0.52, 0], hull: 0.08, edges: false });
    // Pilot silhouette seated inside cockpit canopy (helmet + dark visor + navy shoulders)
    addCel(heliGroup, new THREE.BoxGeometry(0.72, 0.85, 1.05), heliNavyMat, { pos: [-3.10, 0.20, 0.15], edges: false });
    addCel(heliGroup, new THREE.SphereGeometry(0.36, 12, 10), makeToonMat(0xe2e8f0), { pos: [-3.15, 0.88, 0.15], edges: false });
    addCel(heliGroup, new THREE.BoxGeometry(0.28, 0.22, 0.42), mullionInkMat, { pos: [-3.42, 0.86, 0.15], edges: false });
    // Dark-ink curved windshield mullions (center vertical bow + horizontal equator bar + cabin frame)
    const bowGeo = new THREE.TorusGeometry(1.32, 0.065, 8, 22, Math.PI);
    const bowCenter = new THREE.Mesh(bowGeo, mullionInkMat);
    bowCenter.position.set(-2.85, 0.52, 0);
    bowCenter.scale.set(1.46, 0.94, 1.0);
    bowCenter.rotation.z = Math.PI / 2;
    heliGroup.add(bowCenter);
    const bowHoriz = new THREE.Mesh(bowGeo, mullionInkMat);
    bowHoriz.position.set(-2.85, 0.52, 0);
    bowHoriz.scale.set(1.46, 1.04, 1.0);
    bowHoriz.rotation.x = Math.PI / 2;
    bowHoriz.rotation.z = Math.PI / 2;
    heliGroup.add(bowHoriz);
    // Cockpit frame strut
    addCel(heliGroup, new THREE.BoxGeometry(0.18, 1.9, 2.55), heliNavyMat, { pos: [-2.75, 0.55, 0], edges: false });
    // Turbine Engine Housing on roof
    addCel(heliGroup, new THREE.BoxGeometry(3.4, 0.88, 1.55), heliNavyMat, { pos: [0.4, 2.15, 0], hull: 0.07 });
    // Twin Exhaust Pipes
    [-0.45, 0.45].forEach(function (ez) {
      addCel(heliGroup, new THREE.CylinderGeometry(0.2, 0.22, 0.85, 8), heliMetalMat, {
        pos: [2.25, 2.18, ez],
        rot: [0, 0, Math.PI / 2],
        edges: false,
      });
    });

    // Tapered Tail Boom (extending +X)
    addCel(heliGroup, new THREE.CylinderGeometry(0.28, 0.58, 6.2, 8), heliYellowMat, {
      pos: [5.4, 1.05, 0],
      rot: [0, 0, -Math.PI / 2 + 0.06],
      hull: 0.07,
    });
    // Vertical Tail Fin
    addCel(heliGroup, new THREE.BoxGeometry(1.25, 2.45, 0.22), heliNavyMat, {
      pos: [8.45, 1.65, 0],
      rot: [0, 0, -0.22],
      hull: 0.06,
    });
    // Horizontal Tail Stabilizer
    addCel(heliGroup, new THREE.BoxGeometry(0.75, 0.16, 2.2), heliYellowMat, {
      pos: [7.6, 1.25, 0],
      hull: 0.04,
    });

    // Spinning Tail Rotor
    const tailRotor = new THREE.Group();
    tailRotor.position.set(8.55, 1.75, 0.34);
    heliGroup.add(tailRotor);
    addCel(tailRotor, new THREE.BoxGeometry(0.22, 2.2, 0.06), heliNavyMat, { edges: false });
    addCel(tailRotor, new THREE.BoxGeometry(2.2, 0.22, 0.06), heliYellowMat, { edges: false });
    addCel(tailRotor, new THREE.CylinderGeometry(0.18, 0.18, 0.22, 8), heliMetalMat, {
      rot: [Math.PI / 2, 0, 0],
      edges: false,
    });

    // Main Rotor Mast & 4-Blade Spinning Rotor (radius 4.35 -> z_min = 9.2 - 4.35 = 4.85, 1.65u clear of wire at z=3.2!)
    addCel(heliGroup, new THREE.CylinderGeometry(0.22, 0.26, 1.1, 10), towerDarkMat, { pos: [0, 2.95, 0] });
    const mainRotor = new THREE.Group();
    mainRotor.position.set(0, 3.45, 0);
    heliGroup.add(mainRotor);
    addCel(mainRotor, new THREE.CylinderGeometry(0.45, 0.45, 0.28, 12), heliNavyMat, { hull: 0.04 });
    for (let b = 0; b < 4; b++) {
      const bg = new THREE.Group();
      bg.rotation.y = (b / 4) * Math.PI * 2;
      addCel(bg, new THREE.BoxGeometry(4.25, 0.08, 0.36), towerDarkMat, { pos: [2.2, 0, 0], hull: 0.03 });
      addCel(bg, new THREE.BoxGeometry(0.55, 0.09, 0.38), heliYellowMat, { pos: [4.05, 0, 0], edges: false });
      mainRotor.add(bg);
    }
    const rotorBlurMat = new THREE.MeshBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rotorDisc = new THREE.Mesh(new THREE.RingGeometry(1.1, 4.32, 32), rotorBlurMat);
    rotorDisc.rotation.x = -Math.PI / 2;
    rotorDisc.position.y = -0.04;
    mainRotor.add(rotorDisc);

    // Landing Skids & Extended Side Work Platform (projecting -Z toward live 400kV wire)
    [-1.45, 1.45].forEach(function (sz) {
      addCel(heliGroup, new THREE.CylinderGeometry(0.11, 0.11, 5.8, 8), towerDarkMat, {
        pos: [-0.3, -1.55, sz],
        rot: [0, 0, Math.PI / 2],
        hull: 0.03,
      });
      [-1.5, 1.2].forEach(function (sx) {
        addCel(heliGroup, new THREE.CylinderGeometry(0.09, 0.09, 1.3, 6), towerDarkMat, {
          pos: [sx, -0.95, sz * 0.86],
          rot: [sz > 0 ? -0.24 : 0.24, 0, 0],
          edges: false,
        });
      });
    });

    // Side Work Platform extending toward front-left wire corner (100% visible from -X,+Z camera!)
    addCel(heliGroup, new THREE.BoxGeometry(2.55, 0.22, 1.95), heliMetalMat, {
      pos: [-3.25, -1.42, -2.55],
      hull: 0.05,
    });
    // Safety handrail on platform
    addCel(heliGroup, new THREE.BoxGeometry(2.55, 0.1, 0.1), heliYellowMat, { pos: [-3.25, -0.45, -3.45] });

    // Live 3D Fuselage Voltage Meter Screen mounted cleanly on upper cabin/roof pod with generous right margin!
    const heliScreen = C.buildDynamicScreenTexture(448, 256);
    const heliMeterGroup = new THREE.Group();
    heliMeterGroup.position.set(-1.58, 2.38, 1.32);
    heliMeterGroup.rotation.y = -0.58;
    heliGroup.add(heliMeterGroup);
    addCel(heliMeterGroup, new THREE.BoxGeometry(2.85, 1.66, 0.18), makeToonMat(0x162033), { hull: 0.05 });
    const heliScreenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.64, 1.46),
      new THREE.MeshBasicMaterial({ map: heliScreen.texture })
    );
    heliScreenMesh.position.z = 0.105;
    heliMeterGroup.add(heliScreenMesh);

    // Lineman in Shimmering Silver Metallic Faraday Suit standing prominently on Front-Left Platform
    // World position: (-23.6, heliWireY - 0.95, +6.1) — 100% unobstructed in front-left of helicopter!
    const linemanGroup = new THREE.Group();
    linemanGroup.position.set(-3.45, -1.32, -2.85);
    heliGroup.add(linemanGroup);

    const faradaySuitMat = makeToonMat(0xdce7f3, { emissive: 0x3b5984, emissiveIntensity: 0.16 });
    const faradayVisorMat = makeToonMat(0x38bdf8, { emissive: 0x1e88e5, emissiveIntensity: 0.28 });
    const faradayTrimMat = makeToonMat(0x64748b);

    // Legs & Boots on platform
    [-0.24, 0.24].forEach(function (lx) {
      addCel(linemanGroup, new THREE.CylinderGeometry(0.16, 0.15, 1.15, 8), faradaySuitMat, {
        pos: [lx, 0.58, 0],
        hull: 0.04,
        edges: false,
      });
    });
    // Silver Torso & Harness
    addCel(linemanGroup, new THREE.BoxGeometry(0.92, 1.18, 0.54), faradaySuitMat, {
      pos: [0, 1.68, 0],
      hull: 0.055,
    });
    addCel(linemanGroup, new THREE.BoxGeometry(0.96, 0.16, 0.58), heliYellowMat, { pos: [0, 1.55, 0], edges: false });
    // Silver Faraday Hood & Reflective Blue Visor
    addCel(linemanGroup, new THREE.SphereGeometry(0.38, 12, 10), faradaySuitMat, {
      pos: [0, 2.62, 0],
      hull: 0.045,
      edges: false,
    });
    addCel(linemanGroup, new THREE.BoxGeometry(0.52, 0.26, 0.24), faradayVisorMat, {
      pos: [0, 2.64, -0.28],
      hull: 0.03,
    });

    // Articulated Right Arm + Metal Bonding Wand (reaches straight in -Z from z=6.25 to wire z=3.2!)
    const wandPivot = new THREE.Group();
    wandPivot.position.set(0.45, 2.02, -0.25);
    linemanGroup.add(wandPivot);
    addCel(wandPivot, new THREE.CylinderGeometry(0.12, 0.11, 0.85, 8), faradaySuitMat, {
      pos: [0, 0, -0.42],
      rot: [Math.PI / 2, 0, 0],
      hull: 0.035,
      edges: false,
    });
    // Insulated handle + shiny metal bonding rod
    addCel(wandPivot, new THREE.CylinderGeometry(0.06, 0.06, 2.25, 8), faradayTrimMat, {
      pos: [0, 0, -1.78],
      rot: [Math.PI / 2, 0, 0],
      hull: 0.025,
      edges: false,
    });
    const wandTipMesh = addCel(wandPivot, new THREE.SphereGeometry(0.14, 10, 8), makeToonMat(0xffe066), {
      pos: [0, 0, -2.92],
      hull: 0.03,
      edges: false,
    });

    // Left arm (relaxed cleanly down at his side until bonded >= 73.8s, then reaches forward onto live wire!)
    const linemanWorkArm = new THREE.Group();
    linemanWorkArm.position.set(-0.52, 2.02, -0.05);
    linemanGroup.add(linemanWorkArm);
    addCel(linemanWorkArm, new THREE.CylinderGeometry(0.12, 0.11, 0.96, 8), faradaySuitMat, {
      pos: [-0.04, -0.45, 0],
      rot: [0, 0, -0.10],
      hull: 0.035,
      edges: false,
    });

    // Bonding Clamp & Flexible Yellow Cable (visible once clamped >= 73.38s!)
    const bondingClampGroup = new THREE.Group();
    scene.add(bondingClampGroup);
    addCel(bondingClampGroup, new THREE.BoxGeometry(0.46, 0.50, 0.46), heliYellowMat, {
      pos: [-23.6, heliWireY, 3.2],
      hull: 0.04,
    });
    const clampCableCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-23.6, heliWireY, 3.2),
      new THREE.Vector3(-23.4, heliWireY - 1.05, 4.7),
      new THREE.Vector3(-23.6, heliWireY - 0.85, 6.1)
    );
    bondingClampGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(clampCableCurve, 18, 0.085, 6, false), heliYellowMat)
    );
    bondingClampGroup.visible = false;

    // Blue-White Charging Arcs & Sparks between Wire and Wand Tip (68.66s .. 73.38s)
    const heliArcGroup = new THREE.Group();
    scene.add(heliArcGroup);
    const arcCyanMat = new THREE.MeshBasicMaterial({ color: 0x45dcff });
    const arcPaths = [
      [
        new THREE.Vector3(-23.6, heliWireY, 3.2),
        new THREE.Vector3(-23.35, heliWireY + 0.42, 3.55),
        new THREE.Vector3(-23.82, heliWireY + 0.16, 3.92),
        new THREE.Vector3(-23.5, heliWireY + 0.55, 4.25),
      ],
      [
        new THREE.Vector3(-23.6, heliWireY, 3.2),
        new THREE.Vector3(-23.90, heliWireY - 0.22, 3.50),
        new THREE.Vector3(-23.42, heliWireY + 0.28, 3.88),
        new THREE.Vector3(-23.5, heliWireY + 0.55, 4.25),
      ],
    ];
    const heliBoltA = C.buildJaggedBoltGroup(arcPaths[0], 0.14, arcCyanMat);
    const heliBoltB = C.buildJaggedBoltGroup(arcPaths[1], 0.09, boltWhiteMat);
    heliArcGroup.add(heliBoltA, heliBoltB);

    // Crisp mini starburst at wire-wand arc point so blue arcs POP unmistakably!
    const heliArcStar = C.buildStarburstFlash({ boltCount: 8, sparkCount: 14 });
    heliArcStar.group.position.set(-23.6, heliWireY + 0.12, 3.35);
    heliArcStar.group.scale.setScalar(0.55);
    scene.add(heliArcStar.group);

    const heliSparks = [];
    for (let i = 0; i < 16; i++) {
      const sp = new THREE.Mesh(
        new THREE.SphereGeometry(0.14, 6, 6),
        i % 2 === 0 ? boltWhiteMat : arcCyanMat
      );
      heliArcGroup.add(sp);
      heliSparks.push({
        mesh: sp,
        dx: (hash01(i * 11 + 1) - 0.5) * 1.9,
        dy: hash01(i * 13 + 2) * 1.6 - 0.3,
        dz: (hash01(i * 17 + 3) - 0.5) * 1.6,
      });
    }
    heliArcGroup.visible = false;

    // Helicopter Golden 400 kV Equipotential Halo (grows as helicopter charges to 400 kV!)
    const heliAuraMat = new THREE.MeshBasicMaterial({
      color: 0xffd84a,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
    });
    const heliAura = new THREE.Mesh(new THREE.SphereGeometry(4.2, 16, 14), heliAuraMat);
    heliAura.scale.set(1.28, 0.72, 0.92);
    heliAura.position.set(0, 0.45, -0.5);
    heliGroup.add(heliAura);

    // ------------------------------------------------------------------------
    // 2H. HERO 5 — Full-Enclosure Modern Indoor Desk Studio & Phone Charger (x=-56, z=26)
    // Tall studio walls + interior ceiling + cornice beam so ZERO exterior grass/trees leak!
    // ------------------------------------------------------------------------
    const deskZone = new THREE.Group();
    deskZone.position.set(-56, 0, 26);
    scene.add(deskZone);

    const wallCreamMat = makeToonMat(0xece4d4);
    const wallSideMat = makeToonMat(0xe2d8c5);
    const ceilingMat = makeToonMat(0xf5f2eb);
    const corniceMat = makeToonMat(0x3a4a62);

    // Warm timber interior floor + full-height back wall + side walls + interior ceiling & cornice!
    addCel(deskZone, new THREE.BoxGeometry(26.0, 0.45, 14.0), makeToonMat(0xffffff, { map: C.createWoodFloorTex() }), {
      pos: [-0.8, 0.22, 0.5],
    });
    // Full-height back studio wall (y = 0 .. 12.6, local z = -4.2 -> world z = 21.8)
    addCel(deskZone, new THREE.BoxGeometry(26.0, 12.6, 0.55), wallCreamMat, {
      pos: [-0.8, 6.3, -4.2],
      hull: 0.08,
    });
    // Left & Right enclosed interior side walls (prevent any outdoor grass/sky edge leaks!)
    addCel(deskZone, new THREE.BoxGeometry(0.55, 11.4, 14.0), wallSideMat, { pos: [-11.5, 5.7, 2.5] });
    addCel(deskZone, new THREE.BoxGeometry(0.55, 11.4, 14.0), wallSideMat, { pos: [10.0, 5.7, 2.5] });
    // Interior Ceiling + Crown Cornice Beam (visible when inside room, fades cleanly during aerial approach!)
    const deskCoverGroup = new THREE.Group();
    deskZone.add(deskCoverGroup);
    addCel(deskCoverGroup, new THREE.BoxGeometry(25.5, 0.55, 11.2), ceilingMat, { pos: [-0.8, 9.6, 0.8] });
    addCel(deskZone, new THREE.BoxGeometry(25.5, 0.52, 0.72), corniceMat, { pos: [-0.8, 9.15, -3.95] });
    // Baseboard trim
    addCel(deskZone, new THREE.BoxGeometry(26.0, 0.45, 0.68), corniceMat, { pos: [-0.8, 0.65, -4.15] });

    // Framed Sunlit Studio Window on left side of back wall (shows sunlit sky+clouds cleanly inside frame only!)
    const winSkyTex = C.makeCanvasTex(256, 256, function (ctx, w, h) {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "#4CB0F5");
      g.addColorStop(0.68, "#B4E3FF");
      g.addColorStop(0.70, "#50B254");
      g.addColorStop(1, "#3A9440");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(82, 74, 28, 0, Math.PI * 2);
      ctx.arc(114, 68, 34, 0, Math.PI * 2);
      ctx.arc(146, 76, 24, 0, Math.PI * 2);
      ctx.fill();
    });
    addCel(deskZone, new THREE.BoxGeometry(3.4, 3.2, 0.16), makeToonMat(0x23324a), { pos: [-5.1, 5.3, -3.90] });
    const winPane = new THREE.Mesh(new THREE.PlaneGeometry(3.12, 2.92), new THREE.MeshBasicMaterial({ map: winSkyTex }));
    winPane.position.set(-5.1, 5.3, -3.80);
    deskZone.add(winPane);
    addCel(deskZone, new THREE.BoxGeometry(3.4, 0.18, 0.24), makeToonMat(0xffffff), { pos: [-5.1, 5.3, -3.78] });
    addCel(deskZone, new THREE.BoxGeometry(0.18, 3.2, 0.24), makeToonMat(0xffffff), { pos: [-5.1, 5.3, -3.78] });

    // Modern Walnut & Steel Studio Desk (top surface y = 2.42!)
    addCel(deskZone, new THREE.BoxGeometry(11.6, 0.34, 3.8), makeToonMat(0xa5693d), {
      pos: [0.0, 2.25, -2.0],
      hull: 0.06,
    });
    [-5.0, 5.0].forEach(function (dx) {
      [-3.5, -0.5].forEach(function (dz) {
        addCel(deskZone, new THREE.BoxGeometry(0.24, 2.05, 0.24), towerDarkMat, { pos: [dx, 1.15, dz] });
      });
    });

    // Oversized Hero 3D Wall Outlet (mounted on back wall at local x=-0.2, y=4.15, z=-3.82)
    const outletGroup = new THREE.Group();
    outletGroup.position.set(-0.2, 4.15, -3.82);
    deskZone.add(outletGroup);
    addCel(outletGroup, new THREE.BoxGeometry(2.65, 2.65, 0.26), makeToonMat(0xf4f6fa), { hull: 0.06 });
    const outletFace = new THREE.Mesh(
      new THREE.PlaneGeometry(2.42, 2.42),
      new THREE.MeshBasicMaterial({ map: createOutletFaceTex() })
    );
    outletFace.position.z = 0.145;
    outletGroup.add(outletFace);

    // Oversized Sleek USB Phone Charger Cube + Gleaming Brass/Silver Prongs
    // Unplugs smoothly and RESTS SOLIDLY ON THE WOODEN DESK SURFACE (y=3.16 -> bottom at 2.42 desk top, NEVER floating!)
    const chargerGroup = new THREE.Group();
    chargerGroup.position.set(-0.2, 4.18, -2.85);
    deskZone.add(chargerGroup);
    const chargerWhiteMat = makeToonMat(0xf8fafc);
    const prongBrassMat = makeToonMat(0xffc42e, { emissive: 0x805300, emissiveIntensity: 0.28 });
    const prongCyanMat = makeToonMat(0xcbd5e1);

    addCel(chargerGroup, new THREE.BoxGeometry(1.42, 1.48, 1.22), chargerWhiteMat, { hull: 0.06 });
    addCel(chargerGroup, new THREE.BoxGeometry(1.46, 0.26, 1.26), heliNavyMat, { pos: [0, 0.42, 0], edges: false });
    // Left LIVE 120V Prong (gleaming gold) & Right 0V NEUTRAL Prong (shiny silver)
    addCel(chargerGroup, new THREE.BoxGeometry(0.13, 0.46, 0.85), prongBrassMat, {
      pos: [-0.44, 0.08, -0.90],
      hull: 0.025,
    });
    addCel(chargerGroup, new THREE.BoxGeometry(0.13, 0.52, 0.85), prongCyanMat, {
      pos: [0.44, 0.08, -0.90],
      hull: 0.025,
    });

    // Clean Desk-Level USB Cable connecting desk-resting charger to tilted Smartphone (never blocks wall outlet!)
    const usbCableCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(-1.95, 2.62, -1.65),
      new THREE.Vector3(-2.65, 2.52, -1.35),
      new THREE.Vector3(-3.35, 2.62, -1.65)
    );
    addCel(deskZone, new THREE.TubeGeometry(usbCableCurve, 18, 0.07, 6, false), chargerWhiteMat, { edges: false });

    const phoneStand = new THREE.Group();
    phoneStand.position.set(-3.75, 3.22, -1.75);
    phoneStand.rotation.set(-0.25, 0.28, 0);
    deskZone.add(phoneStand);
    addCel(phoneStand, new THREE.BoxGeometry(1.18, 2.15, 0.16), makeToonMat(0x1b2436), { hull: 0.05 });
    const phoneScreenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.02, 1.92),
      new THREE.MeshBasicMaterial({ map: createPhoneScreenTex() })
    );
    phoneScreenMesh.position.z = 0.095;
    phoneStand.add(phoneScreenMesh);

    // Recognizable Insulated Electrical Test Probe / Screwdriver touching ONLY the single 120V HOT slot!
    const probeGroup = new THREE.Group();
    probeGroup.position.set(-0.62, 4.18, -3.55);
    deskZone.add(probeGroup);
    const probeRedMat = makeToonMat(0xe63946);
    const probeYellowMat = makeToonMat(0xffc42e);
    const probeMetalMat = makeToonMat(0xe2e8f0);
    // Metallic screwdriver shaft + tip touching (0, 0, 0) = exact 120V HOT slot!
    addCel(probeGroup, new THREE.CylinderGeometry(0.055, 0.028, 1.35, 8), probeMetalMat, {
      pos: [0, 0, 0.68],
      rot: [Math.PI / 2, 0, 0],
      hull: 0.02,
      edges: false,
    });
    // Flared finger guard + bold red/yellow insulated screwdriver handle
    addCel(probeGroup, new THREE.CylinderGeometry(0.24, 0.20, 0.16, 10), probeYellowMat, {
      pos: [0, 0, 1.38],
      rot: [Math.PI / 2, 0, 0],
      hull: 0.03,
      edges: false,
    });
    addCel(probeGroup, new THREE.CylinderGeometry(0.21, 0.23, 1.35, 10), probeRedMat, {
      pos: [0, 0, 2.12],
      rot: [Math.PI / 2, 0, 0],
      hull: 0.04,
      edges: false,
    });
    addCel(probeGroup, new THREE.CylinderGeometry(0.225, 0.225, 0.24, 10), probeYellowMat, {
      pos: [0, 0, 2.15],
      rot: [Math.PI / 2, 0, 0],
      edges: false,
    });
    probeGroup.rotation.set(-0.28, -0.35, 0);
    probeGroup.visible = false;

    // Live 3D Desk Voltage Monitor positioned cleanly IN-FRAME with generous right margin (local x=2.22)!
    const deskScreen = C.buildDynamicScreenTexture(384, 384);
    const deskMeter = new THREE.Group();
    deskMeter.position.set(2.22, 3.85, -3.28);
    deskMeter.rotation.y = -0.22;
    deskZone.add(deskMeter);
    addCel(deskMeter, new THREE.BoxGeometry(2.08, 2.08, 0.30), makeToonMat(0x23324a), { hull: 0.06 });
    const deskScreenMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.86, 1.86),
      new THREE.MeshBasicMaterial({ map: deskScreen.texture })
    );
    deskScreenMesh.position.z = 0.165;
    deskMeter.add(deskScreenMesh);

    // Hidden Copper Ground Pipe below desk + Cheeky Red Warning Arc anchored cleanly on exposed 120V slot!
    addCel(deskZone, new THREE.CylinderGeometry(0.14, 0.14, 4.2, 8), makeToonMat(0xb87333), {
      pos: [-0.2, 0.72, -3.55],
      rot: [0, 0, Math.PI / 2],
      hull: 0.03,
    });
    const deskWarnArc = new THREE.Group();
    deskZone.add(deskWarnArc);
    const deskArcPath = [
      new THREE.Vector3(-0.62, 4.18, -3.55),
      new THREE.Vector3(-0.42, 3.25, -3.35),
      new THREE.Vector3(-0.82, 2.35, -3.45),
      new THREE.Vector3(-0.35, 1.45, -3.50),
      new THREE.Vector3(-0.25, 0.75, -3.55),
    ];
    deskWarnArc.add(C.buildJaggedBoltGroup(deskArcPath, 0.12, boltRedMat));
    deskWarnArc.add(C.buildJaggedBoltGroup(deskArcPath, 0.06, boltWhiteMat));
    deskWarnArc.visible = false;

    const deskFlash = C.buildStarburstFlash({ boltCount: 8, sparkCount: 12 });
    deskFlash.group.position.set(-0.62, 4.18, -3.50);
    deskFlash.group.scale.setScalar(0.50);
    deskZone.add(deskFlash.group);

    // ------------------------------------------------------------------------
    // 3. Camera Spline + Helper Colors for Sunset Interpolation
    // ------------------------------------------------------------------------
    const spline = C.createCameraSpline(CAM_KEYS, { longFlightDist: 26, driftAmpX: 0.28, driftAmpY: 0.18 });
    const tmpV = new THREE.Vector3();

    const colDayClear = new THREE.Color(0x52b2f8);
    const colSunClear = new THREE.Color(0xd97352);
    const colDayFog = new THREE.Color(0x9bd7ff);
    const colSunFog = new THREE.Color(0xf09f6d);
    const colHemiDay = new THREE.Color(0xd0ebff);
    const colHemiSun = new THREE.Color(0xff9f68);
    const colGndDay = new THREE.Color(0x2d5e31);
    const colGndSun = new THREE.Color(0x3a2838);
    const colSunKeyDay = new THREE.Color(0xfff4dc);
    const colSunKeySet = new THREE.Color(0xffaa52);
    const colRimDay = new THREE.Color(0x7ab8f5);
    const colRimSet = new THREE.Color(0xffcf6e);
    const colDiscDay = new THREE.Color(0xfff099);
    const colDiscSet = new THREE.Color(0xff8424);

    // Shared State Math (used identically by 3D screens AND 2D HUD — ZERO contradictions!)
    function computeTelemetry(t) {
      // Hold Beat 03 red fault cleanly through 42.65s until camera departs (never prematurely resets at 42.0s!)
      const eagleFault = t >= 37.3 && t <= 42.65;
      const humanFault = t >= 50.36 && t <= 54.05;
      const heliCharging = t >= 68.66 && t < 73.38;
      const heliChargeU = clamp01((t - 68.66) / (73.38 - 68.66));
      const heliBonded = t >= 73.38 && t <= 81.2;
      const heliKV = t >= 73.38 ? 400 : heliCharging ? Math.round(smootherstep(heliChargeU) * 400) : 0;
      const heliDeltaKV = 400 - heliKV;
      const deskWarn = t >= 90.25 && t <= 92.0;
      const sunsetU = smootherstep((t - 92.0) / 6.2);
      return {
        eagleFault: eagleFault,
        humanFault: humanFault,
        heliCharging: heliCharging,
        heliChargeU: heliChargeU,
        heliBonded: heliBonded,
        heliKV: heliKV,
        heliDeltaKV: heliDeltaKV,
        deskWarn: deskWarn,
        sunsetU: sunsetU,
      };
    }

    // ------------------------------------------------------------------------
    // 4. Deterministic Frame Update Function
    // ------------------------------------------------------------------------
    function update(t) {
      const st = computeTelemetry(t);

      // 1. Damped Camera Shake on Faults & Cheeky Warning
      let shake = 0;
      if (t >= 37.3 && t < 39.2) shake = Math.exp(-(t - 37.3) * 2.6) * 0.42;
      else if (t >= 50.36 && t < 52.1) shake = Math.exp(-(t - 50.36) * 2.8) * 0.44;
      else if (t >= 90.4 && t < 91.4) shake = Math.exp(-(t - 90.4) * 3.8) * 0.18;

      spline.evalCamera(camera, t, shake);

      // 2. Sky, Clouds & Golden-Amber Sunset Transformation (92.0 .. 98.2s)
      sky.update(t);
      env.update(t);
      const su = st.sunsetU;
      sunsetDomeMat.opacity = su;
      renderer.setClearColor(colDayClear.clone().lerp(colSunClear, su), 1);
      scene.fog.color.copy(colDayFog).lerp(colSunFog, su);

      core.lights.hemi.color.copy(colHemiDay).lerp(colHemiSun, su);
      core.lights.hemi.groundColor.copy(colGndDay).lerp(colGndSun, su);
      core.lights.hemi.intensity = lerp(0.38, 0.34, su);

      core.lights.sun.color.copy(colSunKeyDay).lerp(colSunKeySet, su);
      core.lights.sun.intensity = lerp(0.56, 0.58, su);
      core.lights.sun.position.set(lerp(55, 86, su), lerp(110, 32, su), lerp(75, -82, su));

      core.lights.rim.color.copy(colRimDay).lerp(colRimSet, su);
      core.lights.rim.intensity = lerp(0.16, 0.18, su);

      // Sun disc descends cleanly into horizon glow
      const sx = lerp(115, 72, su);
      const sy = lerp(118, 36, su);
      const sz = lerp(-168, -172, su);
      sky.sunDisc.position.set(sx, sy, sz);
      sky.sunDisc.material.color.copy(colDiscDay).lerp(colDiscSet, su);
      sunHalo.position.set(sx, sy, sz);
      sunHaloMat.opacity = su * 0.34;
      sunHalo.scale.setScalar(0.95 + su * 0.35 + Math.sin(t * 2.2) * 0.04);

      // City skyline windows blaze golden during sunset!
      city.update(t, { windowGlow: lerp(0.35, 1.35, su) });

      // 3. Transmission Power Orbs & Subtle Corona
      for (let i = 0; i < powerOrbs.length; i++) {
        const po = powerOrbs[i];
        const spd = po.isMainHero && t >= 24.5 && t <= 30.0 ? 0.24 : 0.14;
        const u = (t * spd + po.offset) % 1;
        po.curve.getPoint(u, po.g.position);
        const pulse = 0.88 + 0.24 * Math.sin(t * 9.0 + i * 1.4);
        po.g.scale.setScalar(pulse);
      }
      for (let i = 0; i < coronaRings.length; i++) {
        const cr = coronaRings[i];
        const s = 0.72 + 0.38 * Math.abs(Math.sin(t * 14.0 + cr.phase));
        cr.mesh.scale.setScalar(s);
        cr.mesh.visible = !cr.isBirdWire || (t >= 0.4 && t <= 5.2);
      }

      // 4. Hero Bird Animation (breeze feathers, head tilt, blink, equipotential aura & bypass arrows)
      birdBodyPivot.rotation.z = Math.sin(t * 2.3) * 0.045;
      birdBodyPivot.position.y = 0.44 + Math.sin(t * 3.1) * 0.025;
      birdTail.rotation.z = Math.sin(t * 5.8) * 0.11;
      birdCrest.rotation.z = Math.sin(t * 7.2) * 0.14;
      birdLeftWing.rotation.z = -0.18 + Math.sin(t * 3.4) * 0.04;
      birdRightWing.rotation.z = -0.18 + Math.sin(t * 3.4) * 0.04;
      birdHead.rotation.y = Math.sin(t * 1.45) * 0.28;
      birdHead.rotation.z = Math.cos(t * 1.1) * 0.12;
      // Periodic crisp eye blink every ~3.4s
      const blinkCycle = t % 3.4;
      const blinkAmt = blinkCycle > 3.22 ? Math.sin(((blinkCycle - 3.22) / 0.18) * Math.PI) : 0;
      for (let i = 0; i < birdEyelids.length; i++) {
        birdEyelids[i].scale.y = Math.max(0.01, blinkAmt * 1.05);
      }

      // Beat 2 Equipotential Aura, Foot Rings & Bypass Arrows
      const footGlow = smoothPulse(t, 14.4, 30.0, 0.35);
      footRingsMat.opacity = footGlow * (0.72 + 0.25 * Math.sin(t * 7.0));
      for (let i = 0; i < footRings.length; i++) {
        footRings[i].scale.setScalar(0.95 + 0.14 * Math.sin(t * 6.0 + i));
      }

      const auraGlow = smoothPulse(t, 16.7, 30.1, 0.45);
      birdAuraMat.opacity = auraGlow * (0.24 + 0.08 * Math.sin(t * 5.0));
      birdAura.scale.set(
        1.15 + Math.sin(t * 4.0) * 0.04,
        0.96 + Math.cos(t * 4.0) * 0.03,
        0.85
      );

      const bypassVis = smoothPulse(t, 20.3, 29.8, 0.35);
      bypassMat.opacity = bypassVis * 0.92;
      for (let i = 0; i < bypassArrows.length; i++) {
        const ba = bypassArrows[i];
        const u = (t * 0.85 + ba.offset) % 1;
        ba.g.position.set(lerp(-2.8, 2.8, u), -0.34, 0.12);
        ba.g.visible = bypassVis > 0.02;
      }

      // Bird Live 3D Voltage Plaque (scales in 9.2..30.2s)
      const plaquePop = smoothPulse(t, 9.2, 30.2, 0.35);
      birdPlaqueGroup.visible = plaquePop > 0.01;
      birdPlaqueGroup.scale.setScalar(Math.max(0.01, easeOutBack(clamp01((t - 9.2) / 0.35)) * plaquePop));
      const eqShown = t >= 20.36;
      birdScreen.drawTelemetry(
        "400,000 V",
        eqShown ? "ΔV = 0 V" : "BOTH FEET",
        eqShown ? "CURRENT: 0.0 A" : "400kV = 400kV",
        "#22C55E",
        "#FFE066",
        ["#22C55E", "#22C55E", "#FFC42E"],
        "#FFC42E"
      );

      // 5. Hero 2 — Eagle Curved Feathered Wing Sweep & RED Danger Fault (30.4 .. 42.8s)
      // Perched naturally with folded wings (< 34.5s), then sweeps ONLY right wing smoothly up & out
      // to touch grounded steel cross-arm (y=23.95), holds through 42.65s, then departs before Beat 07 sunset!
      const eaglePresent = t < 44.2;
      eagleGroup.visible = eaglePresent;
      towerPlaque.visible = t >= 30.2 && t < 44.2;

      const wingStretchU = smoothstep((t - 34.6) / 2.65) * (1 - smoothstep((t - 42.8) / 0.5));
      eagleLeftWing.rotation.z = lerp(-1.12, -0.58, wingStretchU) + Math.sin(t * 3.4) * 0.03;
      eagleRightInner.rotation.z = lerp(-1.10, 0.48, wingStretchU);
      eagleRightOuter.rotation.z = lerp(-0.38, 0.14, wingStretchU);
      eagleHead.rotation.y = lerp(0.08, 0.36, wingStretchU);

      eagleFlash.update(t, st.eagleFault, 37.3);
      eagleBridgeGroup.visible = st.eagleFault;
      if (st.eagleFault) {
        eagleBridgeGroup.rotation.z = Math.sin(t * 58) * 0.018;
        eagleBody.position.x = Math.sin(t * 68) * 0.06;
        eagleRedAuraMat.opacity = 0.32 + 0.18 * Math.abs(Math.sin(t * 28));
      } else {
        eagleBody.position.x = 0;
        eagleRedAuraMat.opacity = 0;
      }

      if (st.eagleFault) {
        towerScreen.drawTelemetry(
          "FAULT!",
          "ΔV = 400 kV",
          "SURGE: 200+ A",
          "#FF4B4B",
          "#FFE066",
          ["#FF3B3B", "#FF3B3B", "#FF3B3B"],
          "#FF4B4B"
        );
      } else {
        towerScreen.drawTelemetry(
          "TOWER: 0 V",
          "GROUNDED",
          "LINE: 400 kV",
          "#2EA8FF",
          "#FFC42E",
          ["#2EA8FF", "#22C55E", "#FFC42E"],
          "#2EA8FF"
        );
      }

      // 6. Hero 3 — Grounded Human + Metal Ladder (42.8 .. 54.4s)
      for (let i = 0; i < lowOrbs.length; i++) {
        const lo = lowOrbs[i];
        lowWireCurve.getPoint((t * 0.28 + lo.offset) % 1, lo.mesh.position);
      }
      const ladderRaiseU = smootherstep((t - 47.6) / 2.75);
      // Centered ladder leans cleanly up from worker's gripping hands right onto wire (y=7.9, z=-1.5)
      ladderPivot.rotation.x = lerp(0.32, -0.095, ladderRaiseU);
      ladderPivot.rotation.z = lerp(-0.04, 0.0, ladderRaiseU);
      humanArms.rotation.x = lerp(-0.10, 0.28, ladderRaiseU);

      // Ground rings pulse cyan normally, flash crimson during bridge surge
      const ringVis = smoothPulse(t, 44.5, 54.3, 0.35);
      for (let i = 0; i < groundRings.length; i++) {
        const pu = (t * 1.15 + i * 0.33) % 1;
        groundRings[i].scale.setScalar(0.85 + pu * 0.42);
        groundRingMats[i].color.setHex(st.humanFault ? 0xff3b3b : 0x2ea8ff);
        groundRingMats[i].opacity = ringVis * (1 - pu * 0.65);
      }

      humanFlash.update(t, st.humanFault, 50.36);
      humanSurgeGroup.visible = st.humanFault;
      if (st.humanFault) {
        humanSurgeGroup.position.x = Math.sin(t * 72) * 0.04;
        humanRedAuraMat.opacity = 0.28 + 0.16 * Math.abs(Math.sin(t * 32));
        humanScreen.drawTelemetry(
          "BRIDGE!",
          "ΔV = 400 kV",
          "PATH TO 0 V",
          "#FF4B4B",
          "#FFE066",
          ["#FF3B3B", "#FF3B3B", "#FF3B3B"],
          "#FF4B4B"
        );
      } else {
        humanRedAuraMat.opacity = 0;
        humanScreen.drawTelemetry(
          "EARTH: 0 V",
          "LINE: 400 kV",
          "ΔV = 400 kV",
          "#FFC42E",
          "#2EA8FF",
          ["#2EA8FF", "#FFC42E", "#22C55E"],
          "#2EA8FF"
        );
      }

      // 7. Hero 4 — Utility Helicopter + Silver Faraday Lineman (54.4 .. 81.2s)
      // Smoothly flies up & west away from corridor once Beat 05 ends (> 81.2s) so 1:32 sunset climb is 100% clean!
      const heliFlyAwayU = smootherstep((t - 81.2) / 3.4);
      heliGroup.visible = t < 85.0;
      mainRotor.rotation.y = t * 17.5;
      tailRotor.rotation.z = t * 32.0;
      heliGroup.position.x = -20.2 - heliFlyAwayU * 58.0;
      heliGroup.position.y = heliWireY + 0.35 + Math.sin(t * 2.15) * 0.14 + heliFlyAwayU * 32.0;
      heliGroup.rotation.z = Math.sin(t * 1.4) * 0.025 + heliFlyAwayU * 0.18;
      heliGroup.rotation.x = Math.cos(t * 1.7) * 0.018;

      // Bonding wand extends smoothly (65.8 .. 68.6s), holds during blue arcs (68.66 .. 73.38s), retracts once clamped!
      const wandExtendU = smoothstep((t - 65.8) / 2.4) * (1 - smoothstep((t - 73.6) / 0.8));
      wandPivot.rotation.x = lerp(-0.55, 0.04, wandExtendU);
      wandPivot.position.z = lerp(-0.25, -0.58, wandExtendU);

      // Once bonded (>= 73.8s), lineman smoothly raises left work arm forward onto live conductor safely!
      const workU = smoothstep((t - 73.8) / 1.1);
      linemanWorkArm.rotation.x = lerp(0.0, 1.35 + Math.sin(t * 3.5) * 0.08, workU);

      bondingClampGroup.visible = st.heliBonded;
      heliArcGroup.visible = st.heliCharging;
      heliArcStar.update(t, st.heliCharging, 68.66);
      if (st.heliCharging) {
        heliBoltA.scale.setScalar(0.85 + 0.34 * Math.sin(t * 54));
        heliBoltB.scale.setScalar(0.88 + 0.32 * Math.cos(t * 62));
        for (let i = 0; i < heliSparks.length; i++) {
          const sp = heliSparks[i];
          const cyc = (t * 3.2 + i * 0.19) % 1;
          sp.mesh.position.set(
            -23.6 + sp.dx * cyc * 1.45,
            heliWireY + 0.25 + sp.dy * cyc * 1.35 - 1.2 * cyc * cyc,
            3.55 + sp.dz * cyc * 1.15
          );
          sp.mesh.scale.setScalar(Math.max(0.06, 1.15 - cyc));
        }
      }

      // Helicopter Golden Equipotential Halo climbs from 0 -> active as helicopter charges to 400kV
      const heliAuraOp = st.heliBonded
        ? 0.20 + 0.05 * Math.sin(t * 4.5)
        : st.heliCharging
          ? st.heliChargeU * 0.22
          : 0.0;
      heliAuraMat.opacity = heliAuraOp;

      // Live 3D Helicopter Fuselage Screen (100% synced to telemetry math!)
      if (st.heliBonded) {
        heliScreen.drawTelemetry(
          "HELI: 400 kV",
          "ΔV = 0 V",
          "SAFE · BONDED",
          "#22C55E",
          "#FFE066",
          ["#22C55E", "#22C55E", "#FFC42E"],
          "#22C55E"
        );
      } else if (st.heliCharging) {
        heliScreen.drawTelemetry(
          "CHARGING...",
          st.heliKV + " kV",
          "ΔV: " + st.heliDeltaKV + " kV",
          "#45DCFF",
          "#FFE066",
          ["#45DCFF", "#FFC42E", "#45DCFF"],
          "#2EA8FF"
        );
      } else {
        heliScreen.drawTelemetry(
          "HELI: 0 V",
          "ISOLATED",
          "LINE: 400 kV",
          "#FFC42E",
          "#8ED2FF",
          ["#2EA8FF", "#FFC42E", "#64748B"],
          "#FFC42E"
        );
      }

      // 8. Hero 5 — Full Interior Desk Studio & Phone Charger (81.2 .. 92.0s)
      // Show interior ceiling cleanly once camera enters pavilion (camDistDesk < 18)
      const camDistDesk = Math.hypot(camera.position.x + 56, camera.position.z - 26);
      deskCoverGroup.visible = camDistDesk < 16.5;

      // Unplugged charger rests solidly ON wooden desk top (y=3.16 -> bottom at y=2.42, NEVER floating!)
      const pullOutU = smoothPulse(t, 85.0, 91.95, 0.55);
      chargerGroup.position.x = lerp(-0.2, -1.78, pullOutU);
      chargerGroup.position.y = lerp(4.18, 3.16, pullOutU);
      chargerGroup.position.z = lerp(-3.12, -1.95, pullOutU);
      chargerGroup.rotation.y = lerp(0.0, 0.62, pullOutU);
      chargerGroup.rotation.x = lerp(0.0, 0.0, pullOutU);

      // Recognizable insulated screwdriver test probe smoothly touches ONLY the 120V HOT slot (85.2..91.95s)!
      const probeIn = smoothPulse(t, 85.2, 91.95, 0.45);
      probeGroup.visible = probeIn > 0.02;
      probeGroup.position.set(
        lerp(0.65, -0.62, probeIn),
        lerp(3.65, 4.18, probeIn),
        lerp(-1.95, -3.55, probeIn)
      );

      deskWarnArc.visible = st.deskWarn;
      deskFlash.update(t, st.deskWarn, 90.25);
      if (st.deskWarn) {
        deskWarnArc.rotation.z = Math.sin(t * 60) * 0.03;
        deskScreen.drawTelemetry(
          "DON'T TRY!",
          "PATH TO 0 V",
          "120 V → SHOCK",
          "#FF4B4B",
          "#FFE066",
          ["#FF3B3B", "#FF3B3B", "#FF3B3B"],
          "#FF4B4B"
        );
      } else {
        deskScreen.drawTelemetry(
          "OUTLET 120V",
          "1 PIN ONLY",
          "ISOLATED: 0 A",
          "#FFC42E",
          "#22C55E",
          ["#FFC42E", "#2EA8FF", "#22C55E"],
          "#2EA8FF"
        );
      }

      // Render final 3D frame
      renderer.render(scene, camera);
    }

    // ------------------------------------------------------------------------
    // 5. Live 2D HUD & Bottom Voltage-Difference Instrument Sync
    // ------------------------------------------------------------------------
    function updateHUD(t, h) {
      const st = computeTelemetry(t);
      const el = h.el;
      const setDisplay = h.setDisplay;
      const topClear = h.topClear;

      // Upper Compact Telemetry Pills (NEVER overlaps hook banner <=3.35s or top Name-It-Last banner!)
      const showTop = topClear && t >= 3.45 && t < 98.4;
      setDisplay("hud-main", showTop, "flex");

      const p1 = el("hud-pill-primary");
      const p2 = el("hud-pill-secondary");
      if (showTop) {
        if (t < 8.95) {
          p1.className = "hud-pill gold";
          p1.textContent = "LIVE LINE · 400,000 V";
          p2.style.display = "none";
        } else if (t < 30.4) {
          p1.className = "hud-pill gold";
          p1.textContent = "BIRD: 400,000 V";
          p2.style.display = "inline-flex";
          p2.className = "hud-pill green";
          p2.textContent = "ΔV = 0 V · 0.0 A";
        } else if (t < 42.8) {
          if (st.eagleFault) {
            p1.className = "hud-pill red";
            p1.textContent = "BRIDGE: 400 kV → 0 V";
            p2.style.display = "inline-flex";
            p2.className = "hud-pill red";
            p2.textContent = "SURGE!";
          } else {
            p1.className = "hud-pill gold";
            p1.textContent = "WIRE: 400 kV";
            p2.style.display = "inline-flex";
            p2.className = "hud-pill cyan";
            p2.textContent = "TOWER: 0 V";
          }
        } else if (t < 54.4) {
          if (st.humanFault) {
            p1.className = "hud-pill red";
            p1.textContent = "ΔV = 400,000 V";
            p2.style.display = "inline-flex";
            p2.className = "hud-pill red";
            p2.textContent = "LETHAL SURGE";
          } else {
            p1.className = "hud-pill cyan";
            p1.textContent = "BOOTS: 0 V EARTH";
            p2.style.display = "inline-flex";
            p2.className = "hud-pill gold";
            p2.textContent = "WIRE: 400 kV";
          }
        } else if (t < 81.2) {
          if (st.heliBonded) {
            p1.className = "hud-pill gold";
            p1.textContent = "HELI: 400,000 V";
            p2.style.display = "inline-flex";
            p2.className = "hud-pill green";
            p2.textContent = "ΔV = 0 V · SAFE";
          } else if (st.heliCharging) {
            p1.className = "hud-pill cyan";
            p1.textContent = "HELI: " + st.heliKV + ",000 V";
            p2.style.display = "inline-flex";
            p2.className = "hud-pill gold";
            p2.textContent = "ΔV: " + st.heliDeltaKV + " kV";
          } else {
            p1.className = "hud-pill cyan";
            p1.textContent = "HELI: 0 V (ISOLATED)";
            p2.style.display = "inline-flex";
            p2.className = "hud-pill gold";
            p2.textContent = "LINE: 400 kV";
          }
        } else if (t < 92.0) {
          if (st.deskWarn) {
            p1.className = "hud-pill red";
            p1.textContent = "HIDDEN GROUND PATH!";
            p2.style.display = "none";
          } else {
            p1.className = "hud-pill gold";
            p1.textContent = "LIVE: 120 V";
            p2.style.display = "inline-flex";
            p2.className = "hud-pill cyan";
            p2.textContent = "NEUTRAL: 0 V";
          }
        } else {
          p1.className = "hud-pill gold";
          p1.textContent = "400,000 V · ΔV = 0 V";
          p2.style.display = "none";
        }
      }

      // Bottom Live Potential-Difference Meter Dock (visible Beats 2..6: 9.2s .. 92.0s — smooth red danger warning!)
      const showDock = t >= 9.2 && t < 92.0;
      setDisplay("dock-meter", showDock);
      if (showDock) {
        const titleEl = el("meter-title");
        const statusEl = el("meter-status");
        const leftLbl = el("meter-left-label");
        const rightLbl = el("meter-right-label");
        const eqEl = el("meter-eq");
        const barFill = el("meter-delta-fill");

        if (t < 30.4) {
          titleEl.textContent = "POTENTIAL DIFFERENCE (ΔV)";
          statusEl.textContent = "CURRENT: 0.0 A · SAFE";
          statusEl.style.color = "#4ADE80";
          leftLbl.textContent = "LEFT FOOT: 400 kV";
          rightLbl.textContent = "RIGHT FOOT: 400 kV";
          eqEl.textContent = "400,000 V − 400,000 V = 0 V";
          eqEl.style.color = "#4ADE80";
          barFill.style.width = "4%";
          barFill.style.background = "linear-gradient(90deg, #22C55E, #4ADE80)";
        } else if (t < 42.8) {
          titleEl.textContent = "EAGLE WING-TO-TOWER BRIDGE";
          if (st.eagleFault) {
            statusEl.textContent = "CURRENT: 200+ A · DANGER!";
            statusEl.style.color = "#FF4B4B";
            leftLbl.textContent = "WIRE: 400,000 V";
            rightLbl.textContent = "TOWER: 0 V GROUND";
            eqEl.textContent = "400,000 V − 0 V = 400,000 V!";
            eqEl.style.color = "#FF5454";
            barFill.style.width = "100%";
            barFill.style.background = "linear-gradient(90deg, #FF4B4B, #FFC42E)";
          } else {
            statusEl.textContent = "NO CONTACT · 0.0 A";
            statusEl.style.color = "#2EA8FF";
            leftLbl.textContent = "WIRE: 400,000 V";
            rightLbl.textContent = "TOWER: 0 V GROUND";
            eqEl.textContent = "GAP OPEN → NO CURRENT PATH";
            eqEl.style.color = "#FFE066";
            barFill.style.width = "12%";
            barFill.style.background = "linear-gradient(90deg, #2EA8FF, #FFC42E)";
          }
        } else if (t < 54.4) {
          titleEl.textContent = "HUMAN BODY BRIDGE TO EARTH";
          if (st.humanFault) {
            statusEl.textContent = "LETHAL SURGE TO GROUND!";
            statusEl.style.color = "#FF4B4B";
            leftLbl.textContent = "LADDER TOP: 400 kV";
            rightLbl.textContent = "BOOTS: 0 V EARTH";
            eqEl.textContent = "400,000 V → 0 V (ΔV = 400 kV)";
            eqEl.style.color = "#FF5454";
            barFill.style.width = "100%";
            barFill.style.background = "linear-gradient(90deg, #FF3B3B, #FF9933)";
          } else {
            statusEl.textContent = "EARTH LOCKED AT 0 V";
            statusEl.style.color = "#2EA8FF";
            leftLbl.textContent = "OVERHEAD WIRE: 400 kV";
            rightLbl.textContent = "BOOTS: 0 V EARTH";
            eqEl.textContent = "NO BRIDGE YET · ΔV READY";
            eqEl.style.color = "#8ED2FF";
            barFill.style.width = "18%";
            barFill.style.background = "linear-gradient(90deg, #2EA8FF, #60C6FF)";
          }
        } else if (t < 81.2) {
          titleEl.textContent = "HELICOPTER LIVE-LINE BONDING";
          leftLbl.textContent = "LINE: 400 kV";
          rightLbl.textContent = "HELI: " + st.heliKV + " kV";
          if (st.heliBonded) {
            statusEl.textContent = "CLAMPED · ΔV = 0 V · SAFE";
            statusEl.style.color = "#4ADE80";
            eqEl.textContent = "400 kV − 400 kV = 0 V (SAFE!)";
            eqEl.style.color = "#4ADE80";
            barFill.style.width = "4%";
            barFill.style.background = "linear-gradient(90deg, #22C55E, #4ADE80)";
          } else if (st.heliCharging) {
            statusEl.textContent = "ARC CHARGING HELICOPTER...";
            statusEl.style.color = "#45DCFF";
            eqEl.textContent = "ΔV DROPPING: " + st.heliDeltaKV + " kV → 0 V";
            eqEl.style.color = "#45DCFF";
            barFill.style.width = Math.max(6, Math.round((st.heliDeltaKV / 400) * 100)) + "%";
            barFill.style.background = "linear-gradient(90deg, #2EA8FF, #FFC42E)";
          } else {
            statusEl.textContent = "ISOLATED IN MIDAIR";
            statusEl.style.color = "#FFE066";
            eqEl.textContent = "HELI 0 V vs LINE 400 kV (ISOLATED)";
            eqEl.style.color = "#FFE066";
            barFill.style.width = "96%";
            barFill.style.background = "linear-gradient(90deg, #2EA8FF, #FFC42E)";
          }
        } else {
          if (st.deskWarn) {
            titleEl.textContent = "WALL OUTLET · DANGER!";
            statusEl.textContent = "PATH TO GROUND · DANGER!";
            statusEl.style.color = "#FF4B4B";
            leftLbl.textContent = "HOT PIN: 120 V";
            rightLbl.textContent = "HIDDEN GROUND: 0 V";
            eqEl.textContent = "120 V → 0 V GROUND = SHOCK!";
            eqEl.style.color = "#FF5454";
            barFill.style.width = "100%";
            barFill.style.background = "linear-gradient(90deg, #FF3B3B, #FF9933)";
          } else {
            titleEl.textContent = "WALL OUTLET · SAME PHYSICS";
            statusEl.textContent = "1 PIN ISOLATED → 0.0 A";
            statusEl.style.color = "#FFE066";
            leftLbl.textContent = "HOT PIN: 120 V";
            rightLbl.textContent = "NEUTRAL: 0 V";
            eqEl.textContent = "NO RETURN PATH = NO CURRENT";
            eqEl.style.color = "#FFE066";
            barFill.style.width = "10%";
            barFill.style.background = "linear-gradient(90deg, #FFC42E, #2EA8FF)";
          }
        }
      }
    }

    // Dynamic world-space trackers for moving 3D parts (wingtip & bonding wand tip)
    function getEagleWingTip() {
      eagleWingTipObj.updateWorldMatrix(true, false);
      eagleWingTipObj.getWorldPosition(tmpV);
      return { x: tmpV.x, y: tmpV.y, z: tmpV.z };
    }

    function getWandTip() {
      wandTipMesh.updateWorldMatrix(true, false);
      wandTipMesh.getWorldPosition(tmpV);
      return { x: tmpV.x, y: tmpV.y, z: tmpV.z };
    }

    return {
      update: update,
      updateHUD: updateHUD,
      project: core.projectToScreen,
      projectToScreen: core.projectToScreen,
      getEagleWingTip: getEagleWingTip,
      getWandTip: getWandTip,
    };
  }

  global.initWorld3D = initWorld3D;
})(typeof window !== "undefined" ? window : globalThis);
