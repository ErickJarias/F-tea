/* ==========================================================================
   FÚTEA — ESTADIO ARQUITECTÓNICO 3D INTERACTIVO (THREE.JS WEBGL)
   - Superficie de césped táctico en franjas procedurales (Dark & Light Mode)
   - Líneas reglamentarias con grosor real (medialunas, córners, áreas, puntos)
   - Isologo oficial FÚTEA proyectado en el círculo central (recurso original)
   - Doble arco 3D (Norte Champagne Gold + Sur Silver), gradas y 4 torres de luz
   - Capa Broadcast 3D (nodos tácticos + pases luminosos en movimiento)
   - Modos comparables en vivo: 'pure' (A), 'broadcast' (B), 'panels' (C)
   - Cumple estrictamente SKILL 2 (threejs-webgl-performance)
   ========================================================================== */

import * as THREE from 'three';

export function initScrollBall3D() {
  const container = document.getElementById('scroll-play-guide');
  const canvas = document.getElementById('scroll-play-webgl-canvas');
  const hudText = document.getElementById('scroll-play-hud-text');

  if (!container || !canvas) return null;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const motionScale = prefersReducedMotion ? 0.45 : 1.0;

  let isLight = document.documentElement.getAttribute('data-theme') === 'light';

  // 1. Escena 3D y Niebla Atmosférica (FÚTEA Black #050505 / Off White #F5F5F5)
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(isLight ? 0xf5f5f5 : 0x050505, 0.0185);

  const width = window.innerWidth;
  const height = window.innerHeight;
  const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 160);
  camera.position.set(0, 11.8, 26);

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    console.warn('WebGL no disponible para el Estadio 3D:', err);
    return null;
  }

  // Regla 3 SKILL 2: Limitar pixelRatio a máximo 2
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = isLight ? 1.02 : 1.15;

  // 2. Iluminación Arquitectónica de Estadio
  const ambientLight = new THREE.AmbientLight(isLight ? 0xffffff : 0x2a2a2a, isLight ? 1.9 : 1.7);
  scene.add(ambientLight);

  const mainStadiumLight = new THREE.PointLight(0xffffff, 6.2, 75);
  mainStadiumLight.position.set(0, 18, 2);
  scene.add(mainStadiumLight);

  const southLight = new THREE.PointLight(0xd8d8d8, 4.0, 62);
  southLight.position.set(-14, 13, 18);
  scene.add(southLight);

  const northGoalLight = new THREE.PointLight(0xb99a58, 6.0, 52);
  northGoalLight.position.set(0, 10, -25);
  scene.add(northGoalLight);

  const baseLineHex = () => (isLight ? 0x1c1c1c : 0xeaeaea);
  const targetAccentColor = new THREE.Color(baseLineHex());
  const currentAccentColor = new THREE.Color(baseLineHex());

  const stadiumGroup = new THREE.Group();
  scene.add(stadiumGroup);

  const W = 17; // Semiancho cancha (34m)
  const L = 27; // Semilargo cancha (54m)

  // 3.1. Textura Procedural de Césped Táctico en Franjas (Dark / Light)
  function createPitchTexture(lightMode) {
    const size = 1024;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');

    const stripeCount = 14;
    const stripeH = size / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      if (lightMode) {
        ctx.fillStyle = i % 2 === 0 ? '#e6e6e6' : '#dedede';
      } else {
        ctx.fillStyle = i % 2 === 0 ? '#090909' : '#101010';
      }
      ctx.fillRect(0, i * stripeH, size, stripeH + 1);
    }

    // Micro-retícula técnica BP-03 ultra sutil sobre el césped
    ctx.strokeStyle = lightMode ? 'rgba(28, 28, 28, 0.05)' : 'rgba(255, 255, 255, 0.035)';
    ctx.lineWidth = 1;
    const step = size / 16;
    for (let x = 0; x <= size; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();
    }
    for (let y = 0; y <= size; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      ctx.stroke();
    }

    // Viñeta perimetral para fusionar bordes de cancha con el entorno
    const rad = ctx.createRadialGradient(size / 2, size / 2, size * 0.25, size / 2, size / 2, size * 0.65);
    rad.addColorStop(0, 'rgba(0,0,0,0)');
    rad.addColorStop(1, lightMode ? 'rgba(245,245,245,0.45)' : 'rgba(5,5,5,0.62)');
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, size, size);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    tex.needsUpdate = true;
    return tex;
  }

  let pitchTexture = createPitchTexture(isLight);
  const pitchPlaneGeo = new THREE.PlaneGeometry(42, 64, 1, 1);
  pitchPlaneGeo.rotateX(-Math.PI / 2);
  const pitchPlaneMat = new THREE.MeshStandardMaterial({
    map: pitchTexture,
    metalness: isLight ? 0.15 : 0.45,
    roughness: isLight ? 0.72 : 0.48,
    transparent: true,
    opacity: isLight ? 0.85 : 0.94
  });
  const pitchMesh = new THREE.Mesh(pitchPlaneGeo, pitchPlaneMat);
  pitchMesh.position.y = -0.04;
  stadiumGroup.add(pitchMesh);

  // 3.2. Líneas Reglamentarias con Grosor Real (Planos Geométricos — No 1px)
  const markingsGroup = new THREE.Group();
  markingsGroup.position.y = 0.025;
  stadiumGroup.add(markingsGroup);

  const lineMat = new THREE.MeshBasicMaterial({
    color: baseLineHex(),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: isLight ? 0.42 : 0.56
  });

  const goldLineMat = new THREE.MeshBasicMaterial({
    color: 0xb99a58,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: isLight ? 0.65 : 0.72
  });

  const LINE_W = 0.12;

  function addBand(x1, z1, x2, z2, mat = lineMat, thickness = LINE_W) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const geo = new THREE.PlaneGeometry(len, thickness);
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, mat);
    m.position.set((x1 + x2) / 2, 0, (z1 + z2) / 2);
    m.rotation.y = -Math.atan2(dz, dx);
    markingsGroup.add(m);
  }

  function addRectBands(x1, z1, x2, z2, mat = lineMat) {
    addBand(x1, z1, x2, z1, mat);
    addBand(x2, z1, x2, z2, mat);
    addBand(x2, z2, x1, z2, mat);
    addBand(x1, z2, x1, z1, mat);
  }

  // Perímetro exterior + mediocampo
  addRectBands(-W, -L, W, L, lineMat);
  addBand(-W, 0, W, 0, lineMat);

  // Áreas grandes y chicas (Norte y Sur)
  addRectBands(-9.5, -L, 9.5, -L + 7.5, lineMat);
  addRectBands(-4.6, -L, 4.6, -L + 2.8, lineMat);
  addRectBands(-9.5, L - 7.5, 9.5, L, lineMat);
  addRectBands(-4.6, L - 2.8, 4.6, L, lineMat);

  // Puntos penales y punto central
  const spotGeo = new THREE.CircleGeometry(0.24, 24);
  spotGeo.rotateX(-Math.PI / 2);
  const centerSpot = new THREE.Mesh(spotGeo, goldLineMat);
  const penSpotN = new THREE.Mesh(spotGeo, lineMat);
  penSpotN.position.set(0, 0, -L + 5.2);
  const penSpotS = new THREE.Mesh(spotGeo, lineMat);
  penSpotS.position.set(0, 0, L - 5.2);
  markingsGroup.add(centerSpot, penSpotN, penSpotS);

  // Medialunas de las áreas (Arcos penales reales)
  const penArcGeo = new THREE.RingGeometry(3.4, 3.52, 48, 1, -0.78, 1.56);
  penArcGeo.rotateX(-Math.PI / 2);
  const penArcN = new THREE.Mesh(penArcGeo, lineMat);
  penArcN.position.set(0, 0, -L + 5.2);
  penArcN.rotation.y = -Math.PI / 2;
  const penArcS = new THREE.Mesh(penArcGeo, lineMat);
  penArcS.position.set(0, 0, L - 5.2);
  penArcS.rotation.y = Math.PI / 2;
  markingsGroup.add(penArcN, penArcS);

  // 4 Arcos de córner
  const cornerArcGeo = new THREE.RingGeometry(1.05, 1.17, 20, 1, 0, Math.PI / 2);
  cornerArcGeo.rotateX(-Math.PI / 2);
  const corners = [
    { x: -W, z: -L, rot: 0 },
    { x: W, z: -L, rot: -Math.PI / 2 },
    { x: W, z: L, rot: Math.PI },
    { x: -W, z: L, rot: Math.PI / 2 }
  ];
  corners.forEach(c => {
    const arc = new THREE.Mesh(cornerArcGeo, lineMat);
    arc.position.set(c.x, 0, c.z);
    arc.rotation.y = c.rot;
    markingsGroup.add(arc);
  });

  // Círculo Central Champagne Gold + Anillo exterior animado
  const centerCircleGeo = new THREE.RingGeometry(4.45, 4.62, 72);
  centerCircleGeo.rotateX(-Math.PI / 2);
  const centerCircle = new THREE.Mesh(centerCircleGeo, goldLineMat);
  markingsGroup.add(centerCircle);

  const pulseRingGeo = new THREE.RingGeometry(5.25, 5.34, 72);
  pulseRingGeo.rotateX(-Math.PI / 2);
  const pulseRingMat = new THREE.MeshBasicMaterial({
    color: baseLineHex(),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.24
  });
  const pulseRing = new THREE.Mesh(pulseRingGeo, pulseRingMat);
  pulseRing.position.y = 0.04;
  markingsGroup.add(pulseRing);

  // 3.3. Isologo Oficial FÚTEA en el Círculo Central (Recurso Original 808x483 sin deformar)
  const textureLoader = new THREE.TextureLoader();
  const logoMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: isLight ? 0.14 : 0.2,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  let logoTexWhite = null;
  let logoTexBlack = null;
  const logoPlaneGeo = new THREE.PlaneGeometry(5.2, 5.2 / (808 / 483));
  logoPlaneGeo.rotateX(-Math.PI / 2);
  const centerLogoMesh = new THREE.Mesh(logoPlaneGeo, logoMat);
  centerLogoMesh.position.set(0, 0.032, 0);
  stadiumGroup.add(centerLogoMesh);

  function loadCenterLogoTexture(lightMode) {
    const cached = lightMode ? logoTexBlack : logoTexWhite;
    if (cached) {
      logoMat.map = cached;
      logoMat.needsUpdate = true;
      return;
    }
    const url = lightMode
      ? '/assets/brand/logo/logomark/futea-logomark-black.png'
      : '/assets/brand/logo/logomark/futea-logomark-white.png';
    textureLoader.load(
      url,
      tex => {
        tex.colorSpace = THREE.SRGBColorSpace;
        if (lightMode) logoTexBlack = tex;
        else logoTexWhite = tex;
        if (isLight === lightMode) {
          logoMat.map = tex;
          logoMat.needsUpdate = true;
        }
      },
      undefined,
      () => {}
    );
  }
  loadCenterLogoTexture(isLight);

  // 3.4. Doble Arco 3D (Norte Champagne Gold Principal + Sur Silver)
  function buildGoal(zPos, facingSign, netColorHex, emissiveHex) {
    const g = new THREE.Group();
    g.position.set(0, 0, zPos);

    const pMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: emissiveHex,
      emissiveIntensity: 0.28,
      metalness: 0.72,
      roughness: 0.2
    });
    const postGeo = new THREE.CylinderGeometry(0.085, 0.085, 2.7, 14);
    const crossGeo = new THREE.CylinderGeometry(0.085, 0.085, 7.1, 14);

    const postL = new THREE.Mesh(postGeo, pMat);
    postL.position.set(-3.5, 1.35, 0);
    const postR = new THREE.Mesh(postGeo, pMat);
    postR.position.set(3.5, 1.35, 0);
    const bar = new THREE.Mesh(crossGeo, pMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 2.7, 0);
    g.add(postL, postR, bar);

    // Red arquitectónica con malla fina
    const netGeo = new THREE.BoxGeometry(7.0, 2.65, 1.8, 16, 6, 4);
    const netEdges = new THREE.EdgesGeometry(netGeo);
    const nMat = new THREE.LineBasicMaterial({
      color: netColorHex,
      transparent: true,
      opacity: 0.36
    });
    const net = new THREE.LineSegments(netEdges, nMat);
    net.position.set(0, 1.32, facingSign * -0.92);
    g.add(net);

    return g;
  }

  stadiumGroup.add(buildGoal(-L, 1, 0xb99a58, 0xb99a58));
  stadiumGroup.add(buildGoal(L, -1, 0xb8b8b8, 0x444444));

  // 3.5. Silueta Arquitectónica de Gradas Perimetrales + 4 Torres de Iluminación
  const standsMat = new THREE.LineBasicMaterial({
    color: isLight ? 0x999999 : 0x2c2c2c,
    transparent: true,
    opacity: isLight ? 0.32 : 0.45
  });

  const standTiers = [
    { w: 46, l: 68, y: 1.4 },
    { w: 52, l: 74, y: 3.6 },
    { w: 58, l: 80, y: 6.2 }
  ];
  standTiers.forEach(tier => {
    const hw = tier.w / 2;
    const hl = tier.l / 2;
    const pts = [
      new THREE.Vector3(-hw, tier.y, -hl), new THREE.Vector3(hw, tier.y, -hl),
      new THREE.Vector3(hw, tier.y, hl), new THREE.Vector3(-hw, tier.y, hl),
      new THREE.Vector3(-hw, tier.y, -hl)
    ];
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    stadiumGroup.add(new THREE.Line(geo, standsMat));
  });

  // 4 Torres físicas de estadio con luminaria y haces de luz suaves
  const floodlightPositions = [
    [-23, 18, 22],
    [23, 18, 22],
    [-23, 18, -24],
    [23, 18, -24]
  ];
  const pylonGeo = new THREE.CylinderGeometry(0.14, 0.24, 18, 8);
  const pylonMat = new THREE.MeshStandardMaterial({
    color: isLight ? 0x555555 : 0x222222,
    metalness: 0.7,
    roughness: 0.35
  });
  const lampHeadGeo = new THREE.BoxGeometry(2.2, 0.45, 0.35);
  const lampHeadMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.85
  });
  const beamGeo = new THREE.ConeGeometry(8.5, 26, 24, 1, true);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: isLight ? 0.012 : 0.032,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });

  floodlightPositions.forEach(([fx, fy, fz]) => {
    const pylon = new THREE.Mesh(pylonGeo, pylonMat);
    pylon.position.set(fx, fy / 2, fz);
    stadiumGroup.add(pylon);

    const lamp = new THREE.Mesh(lampHeadGeo, lampHeadMat);
    lamp.position.set(fx, fy, fz);
    lamp.lookAt(0, 0, fz * 0.25);
    stadiumGroup.add(lamp);

    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(fx * 0.68, fy * 0.5, fz * 0.8);
    beam.lookAt(0, 0, fz * 0.25);
    beam.rotateX(Math.PI / 2);
    stadiumGroup.add(beam);
  });

  // 3.6. CAPA BROADCAST 3D (Nodos Tácticos + Pases Luminosos en Movimiento — Modos B y C)
  const broadcastGroup = new THREE.Group();
  stadiumGroup.add(broadcastGroup);

  const ecoNodesData = [
    { pos: new THREE.Vector3(0, 0.1, 7.5), color: 0xb99a58 },     // SCORE (Champagne Gold)
    { pos: new THREE.Vector3(-8.2, 0.1, 1.5), color: 0xe6e6e6 },  // ACADEMY
    { pos: new THREE.Vector3(8.2, 0.1, -1.5), color: 0xc8c8c8 },  // MEDIA
    { pos: new THREE.Vector3(-6.4, 0.1, -10), color: 0xffffff },  // SCOUT
    { pos: new THREE.Vector3(6.4, 0.1, -12.5), color: 0xb99a58 }  // PLAY
  ];

  const nodeRingGeo = new THREE.RingGeometry(0.7, 0.92, 36);
  nodeRingGeo.rotateX(-Math.PI / 2);
  const nodePillarGeo = new THREE.CylinderGeometry(0.035, 0.035, 2.0, 8);
  const pulseOrbGeo = new THREE.SphereGeometry(0.2, 16, 16);
  const pulseHaloGeo = new THREE.SphereGeometry(0.42, 16, 16);

  const tacticalBeacons = [];
  const animatedPasses = [];

  ecoNodesData.forEach((n, idx) => {
    const nMat = new THREE.MeshBasicMaterial({
      color: n.color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72
    });
    const ring = new THREE.Mesh(nodeRingGeo, nMat);
    ring.position.copy(n.pos);
    broadcastGroup.add(ring);

    const pMat = new THREE.MeshBasicMaterial({
      color: n.color,
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending
    });
    const pillar = new THREE.Mesh(nodePillarGeo, pMat);
    pillar.position.set(n.pos.x, 1.0, n.pos.z);
    broadcastGroup.add(pillar);
    tacticalBeacons.push({ ring, pillar, phase: idx * 1.15, pos: n.pos });

    // Trayectoria parabólica de pase hacia el siguiente nodo o al arco Norte
    const nextPos = idx < ecoNodesData.length - 1
      ? ecoNodesData[idx + 1].pos
      : new THREE.Vector3(0, 1.35, -L);
    const midPoint = n.pos.clone().lerp(nextPos, 0.5);
    midPoint.y = 2.6 + (idx % 2) * 1.1;

    const passCurve = new THREE.QuadraticBezierCurve3(n.pos, midPoint, nextPos);
    const passGeo = new THREE.BufferGeometry().setFromPoints(passCurve.getPoints(40));
    const passMat = new THREE.LineBasicMaterial({
      color: n.color,
      transparent: true,
      opacity: 0.34
    });
    broadcastGroup.add(new THREE.Line(passGeo, passMat));

    // Pulso luminoso móvil que viaja por la trayectoria de pase
    const orbGroup = new THREE.Group();
    const orbMat = new THREE.MeshBasicMaterial({ color: n.color });
    const haloMat = new THREE.MeshBasicMaterial({
      color: n.color,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    orbGroup.add(new THREE.Mesh(pulseOrbGeo, orbMat), new THREE.Mesh(pulseHaloGeo, haloMat));
    broadcastGroup.add(orbGroup);
    animatedPasses.push({ curve: passCurve, orbGroup, offset: idx * 0.2, speed: 0.22 });
  });

  // Zona táctica reactiva en el suelo al pasar hover por tarjetas de #ecosistema
  const focusZoneGeo = new THREE.RingGeometry(1.5, 2.2, 48);
  focusZoneGeo.rotateX(-Math.PI / 2);
  const focusZoneMat = new THREE.MeshBasicMaterial({
    color: 0xb99a58,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.0
  });
  const focusZoneMesh = new THREE.Mesh(focusZoneGeo, focusZoneMat);
  focusZoneMesh.position.set(0, 0.06, 7.5);
  broadcastGroup.add(focusZoneMesh);
  let targetFocusPos = ecoNodesData[0].pos.clone();
  let targetFocusOpacity = 0.0;

  // 3.7. Partículas Atmosféricas de Estadio
  const PARTICLE_COUNT = 180;
  const pPositions = new Float32Array(PARTICLE_COUNT * 3);
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    pPositions[i * 3] = (Math.random() - 0.5) * 44;
    pPositions[i * 3 + 1] = Math.random() * 14 + 0.4;
    pPositions[i * 3 + 2] = (Math.random() - 0.5) * 62;
  }
  const particlesGeo = new THREE.BufferGeometry();
  particlesGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  const particlesMat = new THREE.PointsMaterial({
    color: 0xb8b8b8,
    size: 0.09,
    transparent: true,
    opacity: isLight ? 0.22 : 0.38,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const stadiumParticles = new THREE.Points(particlesGeo, particlesMat);
  stadiumGroup.add(stadiumParticles);

  // 4. Trayectoria de Cámara de Dron (CAM 01 protagonista sobre el círculo central)
  const cameraPositionCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 11.4, 25.5),    // Cap 1: Hero (Plano aéreo épico sobre círculo central + símbolo FÚTEA)
    new THREE.Vector3(-6.4, 3.2, 12.5),  // Cap 2: Identidad (Ras de cancha hacia círculo central)
    new THREE.Vector3(9.2, 7.6, 2.5),    // Cap 3: Ecosistema (Ángulo táctico isométrico de pases)
    new THREE.Vector3(-5.6, 3.4, -7.5),  // Cap 4: FÚTEA en Acción (Corredor ofensivo hacia el área)
    new THREE.Vector3(4.8, 2.8, -15.5),  // Cap 5: Tienda Oficial (Borde del área grande)
    new THREE.Vector3(0, 2.2, -20.2)     // Cap 6: Alianzas (Frente al Arco Champagne Gold)
  ]);

  const cameraLookAtCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.2, -3.5),     // LookAt Cap 1 (Mira centro iluminado y arco Norte)
    new THREE.Vector3(1.2, 0.5, -1.5),   // LookAt Cap 2
    new THREE.Vector3(0, 0.4, -5.5),     // LookAt Cap 3
    new THREE.Vector3(0, 1.5, -17.5),    // LookAt Cap 4
    new THREE.Vector3(0, 1.4, -25.0),    // LookAt Cap 5
    new THREE.Vector3(0, 1.65, -27.0)    // LookAt Cap 6 (Centro del arco Norte)
  ]);

  // 5. Interacción: Tarjetas del Ecosistema, Selector de Modos A/B/C y HUD Interactivo
  const ecoCards = Array.from(document.querySelectorAll('#ecosistema .bento-box'));
  ecoCards.forEach((card, idx) => {
    const nodeIdx = Math.min(idx, ecoNodesData.length - 1);
    card.addEventListener('mouseenter', () => {
      targetAccentColor.setHex(idx === 0 ? 0xb99a58 : baseLineHex());
      targetFocusPos = ecoNodesData[nodeIdx].pos.clone();
      targetFocusOpacity = 0.65;
    }, { passive: true });
    card.addEventListener('mouseleave', () => {
      targetAccentColor.setHex(baseLineHex());
      targetFocusOpacity = 0.0;
    }, { passive: true });
  });

  // HUD Interactivo de 6 Estaciones (Clic para volar la cámara a cada capítulo)
  const stationBtns = Array.from(document.querySelectorAll('[data-chapter-jump]'));
  stationBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const chNum = btn.getAttribute('data-chapter-jump');
      const targetEl = document.querySelector(`.spatial-chapter[data-camera-chapter="${chNum}"]`);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
      }
    });
  });

  function onThemeChange(e) {
    isLight = e.detail?.theme === 'light';
    scene.fog.color.setHex(isLight ? 0xf5f5f5 : 0x050505);
    renderer.toneMappingExposure = isLight ? 1.02 : 1.15;
    ambientLight.color.setHex(isLight ? 0xffffff : 0x2a2a2a);
    ambientLight.intensity = isLight ? 1.9 : 1.7;

    // Regenerar textura de franjas de césped para Light / Dark Mode y liberar la anterior
    const newTex = createPitchTexture(isLight);
    if (pitchTexture) pitchTexture.dispose();
    pitchTexture = newTex;
    pitchPlaneMat.map = pitchTexture;
    pitchPlaneMat.metalness = isLight ? 0.15 : 0.45;
    pitchPlaneMat.roughness = isLight ? 0.72 : 0.48;
    pitchPlaneMat.opacity = isLight ? 0.85 : 0.94;
    pitchPlaneMat.needsUpdate = true;

    lineMat.opacity = isLight ? 0.42 : 0.56;
    goldLineMat.opacity = isLight ? 0.65 : 0.72;
    standsMat.color.setHex(isLight ? 0x999999 : 0x2c2c2c);
    standsMat.opacity = isLight ? 0.32 : 0.45;
    pylonMat.color.setHex(isLight ? 0x555555 : 0x222222);
    beamMat.opacity = isLight ? 0.012 : 0.032;
    particlesMat.opacity = isLight ? 0.22 : 0.38;
    logoMat.opacity = isLight ? 0.14 : 0.2;
    loadCenterLogoTexture(isLight);

    targetAccentColor.setHex(baseLineHex());
  }
  window.addEventListener('futea:themechange', onThemeChange);

  // 6. Estado de Scroll, Puntero y Loop de Renderizado (SKILL 2)
  let targetScroll = 0;
  let currentScroll = 0;
  let targetMouseX = 0;
  let targetMouseY = 0;
  let currentMouseX = 0;
  let currentMouseY = 0;
  let clockTime = 0;
  let rafId = null;
  let isPageVisible = !document.hidden;
  let activeChapterIndex = 1;

  function computeScrollProgress() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    targetScroll = Math.max(0, Math.min(1, window.scrollY / maxScroll));
  }

  function getCameraChapterInfo(progress) {
    const pct = Math.round(progress * 100);
    if (progress < 0.14) return { idx: 1, label: `CAM 01 • ESTADIO FÚTEA (${pct}%)` };
    if (progress < 0.34) return { idx: 2, label: `CAM 02 • CÍRCULO CENTRAL (${pct}%)` };
    if (progress < 0.58) return { idx: 3, label: `CAM 03 • PIZARRA ECOSISTEMA (${pct}%)` };
    if (progress < 0.76) return { idx: 4, label: `CAM 04 • ZONA DE ACCIÓN (${pct}%)` };
    if (progress < 0.90) return { idx: 5, label: `CAM 05 • MARCAS & SPONSORS (${pct}%)` };
    return { idx: 6, label: `CAM 06 • ARCO PRINCIPAL (${pct}%)` };
  }

  const tempLookAt = new THREE.Vector3();

  function renderFrame() {
    if (!isPageVisible) {
      rafId = null;
      return;
    }

    clockTime += 0.015 * motionScale;

    currentScroll += (targetScroll - currentScroll) * 0.075;
    currentMouseX += (targetMouseX - currentMouseX) * 0.06;
    currentMouseY += (targetMouseY - currentMouseY) * 0.06;

    currentAccentColor.lerp(targetAccentColor, 0.06);
    mainStadiumLight.color.copy(currentAccentColor);
    lineMat.color.copy(currentAccentColor);
    particlesMat.color.copy(currentAccentColor);

    const t = Math.max(0, Math.min(1, currentScroll));
    const camPos = cameraPositionCurve.getPointAt(t);
    const lookPos = cameraLookAtCurve.getPointAt(t);

    // Paneo sutil autónomo en el Hero (t cercano a 0) + parallax reactivo al puntero
    const heroDriftX = (1 - Math.min(1, t * 4)) * Math.sin(clockTime * 0.45) * 1.45;
    camera.position.set(
      camPos.x + heroDriftX + currentMouseX * 1.45,
      camPos.y + currentMouseY * 0.65 + Math.sin(clockTime * 1.1) * 0.08,
      camPos.z
    );

    tempLookAt.set(
      lookPos.x + currentMouseX * 0.85,
      lookPos.y + currentMouseY * 0.4,
      lookPos.z
    );
    camera.lookAt(tempLookAt);

    // Anillo central respirando suavemente
    pulseRing.scale.setScalar(1 + Math.sin(clockTime * 2.0) * 0.05);

    // Animaciones de Capa Broadcast 3D (Nodos tácticos + pases luminosos en movimiento)
    tacticalBeacons.forEach(b => {
      const s = 1 + Math.sin(clockTime * 2.5 + b.phase) * 0.14;
      b.ring.scale.setScalar(s);
    });

    animatedPasses.forEach(ap => {
      const ptT = (clockTime * ap.speed + ap.offset) % 1;
      ap.curve.getPointAt(ptT, ap.orbGroup.position);
    });

    focusZoneMesh.position.lerp(targetFocusPos, 0.1);
    focusZoneMesh.position.y = 0.06;
    focusZoneMat.opacity += (targetFocusOpacity - focusZoneMat.opacity) * 0.1;
    focusZoneMesh.scale.setScalar(1 + Math.sin(clockTime * 3.0) * 0.08);

    stadiumParticles.rotation.y = clockTime * 0.025;

    // Actualizar HUD y estación activa
    const info = getCameraChapterInfo(t);
    if (hudText) {
      hudText.textContent = info.label;
    }
    if (info.idx !== activeChapterIndex) {
      activeChapterIndex = info.idx;
      stationBtns.forEach(btn => {
        btn.classList.toggle('active', Number(btn.getAttribute('data-chapter-jump')) === activeChapterIndex);
      });
    }

    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(renderFrame);
  }

  function startLoop() {
    if (!rafId && isPageVisible) {
      rafId = window.requestAnimationFrame(renderFrame);
    }
  }

  function stopLoop() {
    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function onScroll() {
    computeScrollProgress();
    startLoop();
  }

  function onMouseMove(e) {
    targetMouseX = (e.clientX / window.innerWidth) * 2 - 1;
    targetMouseY = -(e.clientY / window.innerHeight) * 2 + 1;
  }

  // Regla 4 SKILL 2: Sincronizar cámara y renderer en resize
  function onResize() {
    const newW = window.innerWidth;
    const newH = window.innerHeight;
    camera.aspect = newW / newH;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(newW, newH);
    computeScrollProgress();
  }

  function onVisibilityChange() {
    isPageVisible = !document.hidden;
    if (isPageVisible) startLoop();
    else stopLoop();
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('mousemove', onMouseMove, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('visibilitychange', onVisibilityChange);

  computeScrollProgress();
  startLoop();

  // Regla 1 SKILL 2: Limpieza explícita de geometrías, materiales, texturas y renderer
  return {
    dispose() {
      stopLoop();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('futea:themechange', onThemeChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);

      if (pitchTexture) pitchTexture.dispose();
      if (logoTexWhite) logoTexWhite.dispose();
      if (logoTexBlack) logoTexBlack.dispose();

      scene.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) {
            obj.material.forEach(mat => {
              if (mat.map) mat.map.dispose();
              mat.dispose();
            });
          } else {
            if (obj.material.map) obj.material.map.dispose();
            obj.material.dispose();
          }
        }
      });

      renderer.dispose();
    }
  };
}
