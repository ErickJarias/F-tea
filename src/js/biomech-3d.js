/* ==========================================================================
   FÚTEA — MOTOR BIOMECÁNICO 3D (THREE.JS MOCAP SKELETON & BALÍSTICA)
   Estándar de Élite 2026: Nodos cinéticos, órbita 360°, trayectoria 3D y telemetría
   ========================================================================== */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export class BiomechLab3D {
  constructor(containerEl) {
    this.container = containerEl;
    if (!this.container) return;

    this.currentMode = 'futbol'; // 'futbol' | 'futsal'
    this.isXRay = false;
    this.isAnimating = false;
    this.animTime = 0;
    this.activeCameraTarget = null;
    this.rafId = null;
    this.isVisible = true;
    this.isDisposed = false;
    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Coordenadas normalizadas para efecto Parallax con interpolación suave (lerp)
    this.pointerTarget = { x: 0, y: 0 };
    this.pointerCurrent = { x: 0, y: 0 };

    // Configuración por disciplina
    this.disciplines = {
      futbol: {
        name: 'Fútbol Campo (11 vs 11)',
        gestureTag: 'FÚTBOL CAMPO: GOLPEO DE EMPEINE TOTAL & CURVA MAGNUS',
        speed: '98.4 km/h',
        energy: '860 J',
        powerBar: '82%',
        contact: '12.4 ms',
        contactSub: 'Zona: Empeine medio • Deformación 18%',
        spin: '480 RPM (Curva)',
        spinSub: 'Efecto Magnus: Desviación lateral 1.2m',
        surface: 'Césped Natural (Taches FG)',
        surfaceSub: 'Tracción: 0.88 µ • Estabilidad Óptima',
        kneeAngle: '∠ 42° FLEXIÓN',
        torsoAngle: '∠ 16° EJE DINÁMICO',
        forceVector: 'VECTOR: 860 N',
        colorMain: '#00F0FF',
        colorSec: '#00FF87',
        groundColor: 0x05130E,
        gridColor: 0x00FF87,
        trajectoryTarget: new THREE.Vector3(2.1, 2.05, 6.8), // Ángulo superior
        targetLabel: 'ÁNGULO SUPERIOR (GOLAZO)'
      },
      futsal: {
        name: 'Fútbol de Salón (Microfútbol)',
        gestureTag: 'FÚTSAL: PUNTERAZO SECO & PARADA DE SUELA EN COLISEO',
        speed: '112.5 km/h',
        energy: '1,120 J',
        powerBar: '95%',
        contact: '4.2 ms',
        contactSub: 'Zona: Puntera / Empeine rígido • Impacto seco',
        spin: '45 RPM (Sin Comba)',
        spinSub: 'Efecto Láser: Trayectoria rasante y directa',
        surface: 'Maderamen / Coliseo (Suela Lisa IN)',
        surfaceSub: 'Adherencia: 1.15 µ • Fricción Máxima',
        kneeAngle: '∠ 22° FLEXIÓN COMPACTA',
        torsoAngle: '∠ 6° EJE VERTICAL',
        forceVector: 'VECTOR: 1,120 N',
        colorMain: '#FF2A54',
        colorSec: '#FFB800',
        groundColor: 0x140B0A,
        gridColor: 0xFF2A54,
        trajectoryTarget: new THREE.Vector3(1.3, 0.32, 6.8), // Rastrero poste bajo
        targetLabel: 'BASE DEL POSTE (RASANTE)'
      }
    };

    // Poses articulares 3D relativas
    this.poseData = {
      futbol: {
        head: new THREE.Vector3(0, 1.76, 0.06),
        neck: new THREE.Vector3(0, 1.56, 0.04),
        spineUpper: new THREE.Vector3(0, 1.38, 0.01),
        pelvis: new THREE.Vector3(-0.06, 0.96, -0.06),
        shoulderL: new THREE.Vector3(-0.24, 1.45, -0.04),
        elbowL: new THREE.Vector3(-0.44, 1.22, 0.14),
        handL: new THREE.Vector3(-0.58, 1.05, 0.35),
        shoulderR: new THREE.Vector3(0.24, 1.45, -0.01),
        elbowR: new THREE.Vector3(0.46, 1.28, -0.25),
        handR: new THREE.Vector3(0.62, 1.12, -0.45),
        hipL: new THREE.Vector3(-0.16, 0.92, -0.04),
        kneeSupport: new THREE.Vector3(-0.20, 0.48, 0.06),
        ankleSupport: new THREE.Vector3(-0.18, 0.09, 0.12),
        toeSupport: new THREE.Vector3(-0.18, 0.02, 0.28),
        hipR: new THREE.Vector3(0.16, 0.92, -0.04),
        kneeStrike: new THREE.Vector3(0.36, 0.58, -0.38),
        ankleStrike: new THREE.Vector3(0.48, 0.25, -0.15),
        toeStrike: new THREE.Vector3(0.52, 0.18, 0.06)
      },
      futsal: {
        head: new THREE.Vector3(0, 1.74, 0.02),
        neck: new THREE.Vector3(0, 1.54, 0.01),
        spineUpper: new THREE.Vector3(0, 1.36, 0.01),
        pelvis: new THREE.Vector3(-0.03, 0.94, -0.02),
        shoulderL: new THREE.Vector3(-0.21, 1.44, -0.02),
        elbowL: new THREE.Vector3(-0.38, 1.20, 0.10),
        handL: new THREE.Vector3(-0.48, 1.02, 0.22),
        shoulderR: new THREE.Vector3(0.21, 1.44, -0.01),
        elbowR: new THREE.Vector3(0.38, 1.24, -0.18),
        handR: new THREE.Vector3(0.50, 1.08, -0.32),
        hipL: new THREE.Vector3(-0.15, 0.90, -0.02),
        kneeSupport: new THREE.Vector3(-0.16, 0.50, 0.02),
        ankleSupport: new THREE.Vector3(-0.15, 0.08, 0.06),
        toeSupport: new THREE.Vector3(-0.15, 0.02, 0.20),
        hipR: new THREE.Vector3(0.15, 0.90, -0.02),
        kneeStrike: new THREE.Vector3(0.24, 0.52, -0.18),
        ankleStrike: new THREE.Vector3(0.28, 0.22, 0.02),
        toeStrike: new THREE.Vector3(0.30, 0.14, 0.18)
      }
    };

    // Estructura ósea: pares de articulaciones
    this.boneConnections = [
      ['head', 'neck'],
      ['neck', 'spineUpper'],
      ['spineUpper', 'pelvis'],
      ['spineUpper', 'shoulderL'],
      ['shoulderL', 'elbowL'],
      ['elbowL', 'handL'],
      ['spineUpper', 'shoulderR'],
      ['shoulderR', 'elbowR'],
      ['elbowR', 'handR'],
      ['pelvis', 'hipL'],
      ['hipL', 'kneeSupport'],
      ['kneeSupport', 'ankleSupport'],
      ['ankleSupport', 'toeSupport'],
      ['pelvis', 'hipR'],
      ['hipR', 'kneeStrike'],
      ['kneeStrike', 'ankleStrike'],
      ['ankleStrike', 'toeStrike']
    ];

    this.initScene();
    this.createPitchEnvironment();
    this.createGoalPost();
    this.createSkeleton();
    this.createBallAndTrajectory();
    this.createShockwaveRing();
    this.setupEvents();
    this.applyMode('futbol');
    this.startLoop();
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x030508, 0.038);

    const width = this.container.clientWidth || 800;
    const height = this.container.clientHeight || 500;

    this.camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    this.camera.position.set(3.4, 2.1, 3.4);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Inyectar canvas en contenedor
    this.canvas = this.renderer.domElement;
    this.canvas.id = 'biomech-3d-canvas';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.display = 'block';
    this.canvas.style.cursor = 'grab';
    this.container.appendChild(this.canvas);

    // Controles orbitales con amortiguación
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.04; // No traspasar el suelo
    this.controls.minDistance = 1.5;
    this.controls.maxDistance = 14;
    this.controls.target.set(0.3, 1.0, 0.8);
    this.controls.update();

    // Luces de escena
    this.ambientLight = new THREE.AmbientLight(0x102030, 1.6);
    this.scene.add(this.ambientLight);

    this.keyLight = new THREE.DirectionalLight(0x00F0FF, 3.0);
    this.keyLight.position.set(5, 10, 5);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.width = 1024;
    this.keyLight.shadow.mapSize.height = 1024;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x00FF87, 2.2);
    this.rimLight.position.set(-6, 6, -4);
    this.scene.add(this.rimLight);

    this.strikePointLight = new THREE.PointLight(0x00F0FF, 2.5, 4);
    this.strikePointLight.position.set(0.5, 0.3, 0.1);
    this.scene.add(this.strikePointLight);
  }

  createPitchEnvironment() {
    // Grupo de la cancha
    this.pitchGroup = new THREE.Group();

    // Suelo base circular con gradiente oscuro
    const groundGeo = new THREE.CircleGeometry(16, 64);
    this.groundMat = new THREE.MeshStandardMaterial({
      color: 0x05130E,
      roughness: 0.85,
      metalness: 0.2
    });
    const groundMesh = new THREE.Mesh(groundGeo, this.groundMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.receiveShadow = true;
    this.pitchGroup.add(groundMesh);

    // Rejilla polar tecnológica 3D
    this.gridHelper = new THREE.GridHelper(24, 24, 0x00F0FF, 0x0a2830);
    this.gridHelper.position.y = 0.005;
    this.pitchGroup.add(this.gridHelper);

    // Líneas de cancha de fútbol reglamentarias trazadas en 3D
    const lineMat = new THREE.LineBasicMaterial({ color: 0x00F0FF, transparent: true, opacity: 0.45 });
    
    // Línea de tiro / Área de penal (Rectángulo 3D)
    const boxGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-3.5, 0.01, -1.0),
      new THREE.Vector3(3.5, 0.01, -1.0),
      new THREE.Vector3(3.5, 0.01, 7.2),
      new THREE.Vector3(-3.5, 0.01, 7.2),
      new THREE.Vector3(-3.5, 0.01, -1.0)
    ]);
    const boxLine = new THREE.Line(boxGeo, lineMat);
    this.pitchGroup.add(boxLine);

    // Punto penal / origen de disparo
    const spotGeo = new THREE.CircleGeometry(0.14, 24);
    const spotMat = new THREE.MeshBasicMaterial({ color: 0x00F0FF });
    const spot = new THREE.Mesh(spotGeo, spotMat);
    spot.rotation.x = -Math.PI / 2;
    spot.position.set(0.5, 0.015, 0.1);
    this.pitchGroup.add(spot);

    // Círculo concéntrico de escaneo alrededor del atleta
    const radarGeo = new THREE.RingGeometry(1.6, 1.63, 64);
    const radarMat = new THREE.MeshBasicMaterial({ color: 0x00FF87, transparent: true, opacity: 0.5, side: THREE.DoubleSide });
    this.radarRing = new THREE.Mesh(radarGeo, radarMat);
    this.radarRing.rotation.x = -Math.PI / 2;
    this.radarRing.position.set(0.1, 0.018, 0.1);
    this.pitchGroup.add(this.radarRing);

    this.scene.add(this.pitchGroup);
  }

  createGoalPost() {
    // Portería 3D al fondo
    this.goalGroup = new THREE.Group();
    const postMat = new THREE.MeshStandardMaterial({
      color: 0xEEEEEE,
      metalness: 0.8,
      roughness: 0.2
    });

    const postRadius = 0.055;
    const goalWidth = 5.2;
    const goalHeight = 2.44;
    const goalDepth = 1.8;
    const goalZ = 7.0;

    // Postes verticales
    const postGeo = new THREE.CylinderGeometry(postRadius, postRadius, goalHeight, 16);
    const postL = new THREE.Mesh(postGeo, postMat);
    postL.position.set(-goalWidth / 2, goalHeight / 2, goalZ);
    const postR = new THREE.Mesh(postGeo, postMat);
    postR.position.set(goalWidth / 2, goalHeight / 2, goalZ);
    this.goalGroup.add(postL, postR);

    // Travesaño superior
    const barGeo = new THREE.CylinderGeometry(postRadius, postRadius, goalWidth, 16);
    const crossbar = new THREE.Mesh(barGeo, postMat);
    crossbar.rotation.z = Math.PI / 2;
    crossbar.position.set(0, goalHeight, goalZ);
    this.goalGroup.add(crossbar);

    // Red de la portería 3D (Malla geométrica)
    const netMat = new THREE.MeshBasicMaterial({
      color: 0x00F0FF,
      wireframe: true,
      transparent: true,
      opacity: 0.12
    });
    const netGeo = new THREE.BoxGeometry(goalWidth, goalHeight, goalDepth);
    const netMesh = new THREE.Mesh(netGeo, netMat);
    netMesh.position.set(0, goalHeight / 2, goalZ + goalDepth / 2);
    this.goalGroup.add(netMesh);

    this.scene.add(this.goalGroup);
  }

  createSkeleton() {
    this.skeletonGroup = new THREE.Group();
    this.jointMeshes = {};
    this.boneMeshes = [];

    // Geometría y materiales de articulaciones
    const jointGeo = new THREE.SphereGeometry(0.042, 18, 18);
    const footJointGeo = new THREE.SphereGeometry(0.055, 18, 18);

    this.jointMatCyan = new THREE.MeshStandardMaterial({
      color: 0xFFFFFF,
      emissive: 0x00F0FF,
      emissiveIntensity: 1.8,
      roughness: 0.2
    });

    this.jointMatVolt = new THREE.MeshStandardMaterial({
      color: 0xFFFFFF,
      emissive: 0x00FF87,
      emissiveIntensity: 2.2,
      roughness: 0.2
    });

    this.jointMatGold = new THREE.MeshStandardMaterial({
      color: 0xFFFFFF,
      emissive: 0xFFB800,
      emissiveIntensity: 2.4,
      roughness: 0.2
    });

    // Materiales de huesos
    this.boneMatCyan = new THREE.MeshStandardMaterial({
      color: 0x00F0FF,
      roughness: 0.3,
      metalness: 0.8,
      transparent: true,
      opacity: 0.85
    });

    this.boneMatVolt = new THREE.MeshStandardMaterial({
      color: 0x00FF87,
      roughness: 0.2,
      metalness: 0.9,
      emissive: 0x00FF87,
      emissiveIntensity: 0.4
    });

    // Crear esferas de articulaciones
    const currentPose = this.poseData[this.currentMode];
    Object.keys(currentPose).forEach((jointKey) => {
      const pos = currentPose[jointKey];
      const isFoot = jointKey.includes('toe') || jointKey.includes('ankle');
      const mesh = new THREE.Mesh(isFoot ? footJointGeo : jointGeo, this.jointMatCyan);
      mesh.position.copy(pos);
      mesh.castShadow = true;
      this.skeletonGroup.add(mesh);
      this.jointMeshes[jointKey] = mesh;
    });

    // Crear cilindros para cada conexión ósea
    const boneCylinderGeo = new THREE.CylinderGeometry(0.016, 0.016, 1, 12);
    this.boneConnections.forEach(([startKey, endKey]) => {
      const boneMesh = new THREE.Mesh(boneCylinderGeo, this.boneMatCyan);
      boneMesh.castShadow = true;
      this.skeletonGroup.add(boneMesh);
      this.boneMeshes.push({ mesh: boneMesh, startKey, endKey });
    });

    // Silueta holográfica del torso (Fascia torácica / Core de poder)
    const torsoShape = new THREE.BufferGeometry();
    const torsoMat = new THREE.MeshBasicMaterial({
      color: 0x00F0FF,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide
    });
    this.torsoMesh = new THREE.Mesh(torsoShape, torsoMat);
    this.skeletonGroup.add(this.torsoMesh);

    // Vector de fuerza flecha 3D
    this.forceArrow = new THREE.ArrowHelper(
      new THREE.Vector3(0.4, 0.3, 0.8).normalize(),
      currentPose.toeStrike,
      0.65,
      0x00FF87,
      0.14,
      0.08
    );
    this.skeletonGroup.add(this.forceArrow);

    this.scene.add(this.skeletonGroup);
    this.updateBones();
  }

  updateBones() {
    // Actualizar orientación y longitud de cada cilindro óseo
    this.boneMeshes.forEach(({ mesh, startKey, endKey }) => {
      const p1 = this.jointMeshes[startKey].position;
      const p2 = this.jointMeshes[endKey].position;
      const distance = p1.distanceTo(p2);

      mesh.scale.set(1, distance, 1);
      mesh.position.copy(p1).lerp(p2, 0.5);

      const orientation = new THREE.Matrix4();
      const up = new THREE.Vector3(0, 1, 0);
      const dir = new THREE.Vector3().subVectors(p2, p1).normalize();
      orientation.lookAt(p1, p2, up);
      mesh.quaternion.setFromUnitVectors(up, dir);

      // Color diferencial en pierna ejecutora
      if (startKey.includes('Strike') || endKey.includes('Strike')) {
        mesh.material = this.currentMode === 'futbol' ? this.boneMatVolt : this.jointMatGold;
      } else {
        mesh.material = this.boneMatCyan;
      }
    });

    // Actualizar malla del torso
    const pNeck = this.jointMeshes.neck.position;
    const pShoulderL = this.jointMeshes.shoulderL.position;
    const pShoulderR = this.jointMeshes.shoulderR.position;
    const pPelvis = this.jointMeshes.pelvis.position;
    const pHipL = this.jointMeshes.hipL.position;
    const pHipR = this.jointMeshes.hipR.position;

    const vertices = new Float32Array([
      pNeck.x, pNeck.y, pNeck.z,
      pShoulderL.x, pShoulderL.y, pShoulderL.z,
      pHipL.x, pHipL.y, pHipL.z,

      pNeck.x, pNeck.y, pNeck.z,
      pHipL.x, pHipL.y, pHipL.z,
      pPelvis.x, pPelvis.y, pPelvis.z,

      pNeck.x, pNeck.y, pNeck.z,
      pPelvis.x, pPelvis.y, pPelvis.z,
      pHipR.x, pHipR.y, pHipR.z,

      pNeck.x, pNeck.y, pNeck.z,
      pHipR.x, pHipR.y, pHipR.z,
      pShoulderR.x, pShoulderR.y, pShoulderR.z
    ]);
    this.torsoMesh.geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    this.torsoMesh.geometry.computeVertexNormals();

    // Actualizar flecha de fuerza
    const strikePos = this.jointMeshes.toeStrike.position;
    this.forceArrow.position.copy(strikePos);
  }

  createBallAndTrajectory() {
    this.ballGroup = new THREE.Group();

    // Balón 3D con gajos y contraste tecnológico
    const ballGeo = new THREE.SphereGeometry(0.12, 24, 24);
    const ballMat = new THREE.MeshStandardMaterial({
      color: 0xFFFFFF,
      roughness: 0.35,
      metalness: 0.1
    });
    this.ballMesh = new THREE.Mesh(ballGeo, ballMat);
    this.ballMesh.castShadow = true;

    // Cubierta wireframe de hexágonos reflectivos
    const ballWireGeo = new THREE.IcosahedronGeometry(0.125, 2);
    const ballWireMat = new THREE.MeshBasicMaterial({
      color: 0x00F0FF,
      wireframe: true,
      transparent: true,
      opacity: 0.4
    });
    this.ballWire = new THREE.Mesh(ballWireGeo, ballWireMat);
    this.ballMesh.add(this.ballWire);
    this.ballGroup.add(this.ballMesh);

    // Tubo 3D de Trayectoria Balística
    this.trajectoryMesh = null;
    this.rebuildTrajectoryTube();

    this.scene.add(this.ballGroup);
  }

  rebuildTrajectoryTube() {
    if (this.trajectoryMesh) {
      this.scene.remove(this.trajectoryMesh);
      if (this.trajectoryMesh.geometry) this.trajectoryMesh.geometry.dispose();
      if (this.trajectoryMesh.material) {
        if (Array.isArray(this.trajectoryMesh.material)) {
          this.trajectoryMesh.material.forEach(m => m.dispose());
        } else {
          this.trajectoryMesh.material.dispose();
        }
      }
    }

    const cfg = this.disciplines[this.currentMode];
    const pStart = this.poseData[this.currentMode].toeStrike.clone();
    const pEnd = cfg.trajectoryTarget.clone();

    // Curva Catmull-Rom para simular efecto Magnus o láser
    let points;
    if (this.currentMode === 'futbol') {
      // Parábola con curva combada hacia la derecha y arriba
      const pMid1 = new THREE.Vector3(0.9, 1.25, 2.2);
      const pMid2 = new THREE.Vector3(1.6, 2.10, 4.5);
      points = [pStart, pMid1, pMid2, pEnd];
    } else {
      // Futsal: Trayectoria rasante y directa con ligero bote
      const pMid1 = new THREE.Vector3(0.5, 0.22, 2.4);
      const pMid2 = new THREE.Vector3(0.9, 0.26, 4.6);
      points = [pStart, pMid1, pMid2, pEnd];
    }

    this.flightCurve = new THREE.CatmullRomCurve3(points);

    const tubeGeo = new THREE.TubeGeometry(this.flightCurve, 48, 0.024, 8, false);
    const tubeMat = new THREE.MeshBasicMaterial({
      color: this.currentMode === 'futbol' ? 0x00F0FF : 0xFF2A54,
      transparent: true,
      opacity: 0.65,
      wireframe: true
    });
    this.trajectoryMesh = new THREE.Mesh(tubeGeo, tubeMat);
    this.scene.add(this.trajectoryMesh);

    // Ubicar balón al inicio
    this.ballGroup.position.copy(pStart);
  }

  createShockwaveRing() {
    const ringGeo = new THREE.RingGeometry(0.05, 0.09, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00FF87,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide
    });
    this.shockwave = new THREE.Mesh(ringGeo, ringMat);
    this.shockwave.rotation.x = -Math.PI / 2;
    this.scene.add(this.shockwave);
  }

  applyMode(mode) {
    this.currentMode = mode;
    const cfg = this.disciplines[mode];
    const targetPose = this.poseData[mode];

    // Transición suave de posiciones articulares
    Object.keys(targetPose).forEach((key) => {
      const mesh = this.jointMeshes[key];
      if (mesh) {
        mesh.position.copy(targetPose[key]);
      }
    });

    // Materiales de articulaciones
    const mainMat = mode === 'futbol' ? this.jointMatCyan : this.jointMatGold;
    const strikeMat = mode === 'futbol' ? this.jointMatVolt : this.jointMatCyan;

    Object.keys(this.jointMeshes).forEach((key) => {
      this.jointMeshes[key].material = key.includes('Strike') ? strikeMat : mainMat;
    });

    // Iluminación ambiental y suelo
    this.groundMat.color.setHex(cfg.groundColor);
    this.gridHelper.material.color.setHex(cfg.gridColor);
    this.keyLight.color.set(cfg.colorMain);
    this.rimLight.color.set(cfg.colorSec);
    this.strikePointLight.color.set(cfg.colorMain);

    this.rebuildTrajectoryTube();
    this.updateBones();
    this.updateHUDStats();

    // Actualizar clases activas en UI
    const btnFutbol = document.getElementById('btn-mode-futbol');
    const btnFutsal = document.getElementById('btn-mode-futsal');
    if (btnFutbol && btnFutsal) {
      if (mode === 'futbol') {
        btnFutbol.classList.add('active', 'mode-futbol');
        btnFutbol.setAttribute('aria-selected', 'true');
        btnFutsal.classList.remove('active', 'mode-futsal');
        btnFutsal.setAttribute('aria-selected', 'false');
      } else {
        btnFutsal.classList.add('active', 'mode-futsal');
        btnFutsal.setAttribute('aria-selected', 'true');
        btnFutbol.classList.remove('active', 'mode-futbol');
        btnFutbol.setAttribute('aria-selected', 'false');
      }
    }

    // Resetear animación
    this.isAnimating = false;
    this.animTime = 0;
  }

  updateHUDStats() {
    const cfg = this.disciplines[this.currentMode];
    const setTxt = (id, txt) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    };

    setTxt('biomech-gesture-tag', cfg.gestureTag);
    setTxt('bio-val-speed', cfg.speed);
    setTxt('bio-val-contact', cfg.contact);
    setTxt('bio-val-contact-sub', cfg.contactSub);
    setTxt('bio-val-spin', cfg.spin);
    setTxt('bio-val-spin-sub', cfg.spinSub);
    setTxt('bio-val-surface', cfg.surface);
    setTxt('bio-val-surface-sub', cfg.surfaceSub);

    const barEl = document.getElementById('bio-val-bar');
    if (barEl) barEl.style.width = cfg.powerBar;
  }

  setCameraPreset(preset) {
    const duration = 1.0;
    const presets = {
      'orbit': { pos: new THREE.Vector3(3.2, 2.0, 3.2), target: new THREE.Vector3(0.3, 1.0, 0.8) },
      'lateral': { pos: new THREE.Vector3(4.5, 1.25, 0.0), target: new THREE.Vector3(0.0, 0.9, 0.0) },
      'cenital': { pos: new THREE.Vector3(0.1, 5.2, 1.0), target: new THREE.Vector3(0.0, 0.0, 1.0) },
      'portero': { pos: new THREE.Vector3(0.0, 1.4, 7.2), target: new THREE.Vector3(0.2, 1.1, 0.0) }
    };

    const targetConfig = presets[preset] || presets['orbit'];
    this.activeCameraTarget = {
      startPos: this.camera.position.clone(),
      endPos: targetConfig.pos,
      startTarget: this.controls.target.clone(),
      endTarget: targetConfig.target,
      progress: 0
    };
  }

  triggerKickAnimation() {
    this.isAnimating = true;
    this.animTime = 0;
  }

  toggleXRay() {
    this.isXRay = !this.isXRay;
    this.torsoMesh.visible = !this.isXRay;
    this.boneMeshes.forEach(({ mesh }) => {
      mesh.material.wireframe = this.isXRay;
    });
    return this.isXRay;
  }

  setupEvents() {
    // Redimensionamiento responsivo sincronizando cámara y renderer
    this.resizeObserver = new ResizeObserver(() => {
      if (!this.container || this.isDisposed) return;
      const width = this.container.clientWidth || 800;
      const height = this.container.clientHeight || 500;
      this.camera.aspect = width / height;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(width, height);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    });
    this.resizeObserver.observe(this.container);

    // IntersectionObserver para pausar el loop cuando el canvas sale del viewport
    if ('IntersectionObserver' in window) {
      this.visibilityObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          this.isVisible = entry.isIntersecting;
          if (this.isVisible) {
            this.startLoop();
          } else {
            this.stopLoop();
          }
        });
      }, { threshold: 0.05 });
      this.visibilityObserver.observe(this.container);
    }

    // Seguimiento del puntero para rotación Parallax con interpolación lerp
    this.onPointerMove = (e) => {
      if (this.prefersReducedMotion || !this.container) return;
      const rect = this.container.getBoundingClientRect();
      const normX = ((e.clientX - rect.left) / (rect.width || 1)) * 2 - 1;
      const normY = ((e.clientY - rect.top) / (rect.height || 1)) * 2 - 1;
      this.pointerTarget.x = Math.max(-1, Math.min(1, normX));
      this.pointerTarget.y = Math.max(-1, Math.min(1, normY));
    };

    this.onPointerLeave = () => {
      this.pointerTarget.x = 0;
      this.pointerTarget.y = 0;
    };

    this.container.addEventListener('mousemove', this.onPointerMove, { passive: true });
    this.container.addEventListener('mouseleave', this.onPointerLeave, { passive: true });

    // Botones de Modo
    const btnFutbol = document.getElementById('btn-mode-futbol');
    const btnFutsal = document.getElementById('btn-mode-futsal');
    this.onFutbolClick = () => this.applyMode('futbol');
    this.onFutsalClick = () => this.applyMode('futsal');
    if (btnFutbol) btnFutbol.addEventListener('click', this.onFutbolClick);
    if (btnFutsal) btnFutsal.addEventListener('click', this.onFutsalClick);

    // Botón Repetir Impacto / Patear
    const replayBtn = document.getElementById('biomech-replay-btn') || document.getElementById('biomech-trigger-shot-btn');
    this.onReplayClick = () => this.triggerKickAnimation();
    if (replayBtn) replayBtn.addEventListener('click', this.onReplayClick);

    // Botón Rayos X
    const toggleViewBtn = document.getElementById('biomech-toggle-view-btn');
    if (toggleViewBtn) {
      toggleViewBtn.addEventListener('click', () => {
        const active = this.toggleXRay();
        toggleViewBtn.innerHTML = active
          ? '<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M12 2a5 5 0 0 1 5 5v3a5 5 0 0 1-10 0V7a5 5 0 0 1 5-5z"/><path d="M8 15h8M9 19h6"/></svg><span>Modo Sólido</span>'
          : '<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg><span>Modo Rayos X</span>';
      });
    }

    // Botones de presets de cámara 3D
    const cameraBtns = document.querySelectorAll('[data-cam-preset]');
    cameraBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        cameraBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const preset = btn.getAttribute('data-cam-preset');
        this.setCameraPreset(preset);
      });
    });
  }

  startLoop() {
    if (this.rafId !== null || this.isDisposed || !this.isVisible) return;
    this.animate();
  }

  stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  animate() {
    if (this.isDisposed || !this.isVisible) {
      this.rafId = null;
      return;
    }

    this.rafId = requestAnimationFrame(() => this.animate());

    const delta = 0.016;

    // Rotación suave Parallax guiada por el mouse mediante interpolación lineal (lerp)
    if (!this.prefersReducedMotion && this.skeletonGroup && this.pitchGroup) {
      this.pointerCurrent.x = THREE.MathUtils.lerp(this.pointerCurrent.x, this.pointerTarget.x, 0.06);
      this.pointerCurrent.y = THREE.MathUtils.lerp(this.pointerCurrent.y, this.pointerTarget.y, 0.06);

      this.skeletonGroup.rotation.y = this.pointerCurrent.x * 0.24;
      this.skeletonGroup.rotation.x = this.pointerCurrent.y * 0.08;
      this.pitchGroup.rotation.y = this.pointerCurrent.x * 0.05;
    }

    // Transición suave de cámara hacia preset
    if (this.activeCameraTarget) {
      this.activeCameraTarget.progress += delta * 2.2;
      const t = Math.min(this.activeCameraTarget.progress, 1.0);
      const ease = t * (2 - t); // EaseOutQuad

      this.camera.position.lerpVectors(this.activeCameraTarget.startPos, this.activeCameraTarget.endPos, ease);
      this.controls.target.lerpVectors(this.activeCameraTarget.startTarget, this.activeCameraTarget.endTarget, ease);

      if (t >= 1.0) {
        this.activeCameraTarget = null;
      }
    }

    // Rotación suave del radar holográfico
    if (this.radarRing) {
      this.radarRing.rotation.z += 0.005;
    }

    // Animación balística del golpeo y vuelo del balón
    if (this.isAnimating) {
      this.animTime += delta;

      // Fase 1: Swing explosivo de la pierna ejecutora (0.0s a 0.35s)
      if (this.animTime < 0.35) {
        const swingT = this.animTime / 0.35;
        const knee = this.jointMeshes.kneeStrike;
        const ankle = this.jointMeshes.ankleStrike;
        const toe = this.jointMeshes.toeStrike;

        // Retroceso hacia delante acelerado
        toe.position.z = THREE.MathUtils.lerp(0.06, 0.45, swingT);
        toe.position.y = THREE.MathUtils.lerp(0.18, 0.28, Math.sin(swingT * Math.PI));
        this.updateBones();
      }

      // Fase 2: Impacto y Onda de Choque (0.35s a 0.55s)
      if (this.animTime >= 0.35 && this.animTime < 0.55) {
        const ringProgress = (this.animTime - 0.35) / 0.20;
        this.shockwave.position.copy(this.jointMeshes.toeStrike.position);
        this.shockwave.scale.set(1 + ringProgress * 7, 1 + ringProgress * 7, 1);
        this.shockwave.material.opacity = (1 - ringProgress) * 0.9;
      } else {
        this.shockwave.material.opacity = 0;
      }

      // Fase 3: Vuelo parabólico del balón hacia el arco (0.35s a 1.6s)
      if (this.animTime >= 0.35 && this.animTime <= 1.65) {
        const flightT = Math.min((this.animTime - 0.35) / 1.30, 1.0);
        const curvePoint = this.flightCurve.getPointAt(flightT);
        this.ballGroup.position.copy(curvePoint);

        // Rotación aerodinámica de la esfera
        const spinSpeed = this.currentMode === 'futbol' ? 18 : 2;
        this.ballMesh.rotation.y += delta * spinSpeed;
        this.ballMesh.rotation.x += delta * spinSpeed * 0.5;
      }

      // Fin del ciclo y auto-reinicio
      if (this.animTime > 3.4) {
        this.isAnimating = false;
        this.animTime = 0;
        // Restaurar posición de reposo
        const restPose = this.poseData[this.currentMode];
        Object.keys(restPose).forEach((k) => {
          this.jointMeshes[k].position.copy(restPose[k]);
        });
        this.ballGroup.position.copy(restPose.toeStrike);
        this.updateBones();
      }
    } else {
      // Micro-respiración idle del atleta en reposo
      const timeSec = performance.now() * 0.002;
      const breath = Math.sin(timeSec) * 0.008;
      this.jointMeshes.spineUpper.position.y = this.poseData[this.currentMode].spineUpper.y + breath;
      this.jointMeshes.head.position.y = this.poseData[this.currentMode].head.y + breath;
      this.updateBones();

      // Rotación pasiva lenta del balón
      this.ballMesh.rotation.y += 0.008;
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  // Gestión estricta de memoria GPU y ciclo de vida (threejs-webgl-performance)
  dispose() {
    if (this.isDisposed) return;
    this.isDisposed = true;
    this.stopLoop();

    if (this.resizeObserver) this.resizeObserver.disconnect();
    if (this.visibilityObserver) this.visibilityObserver.disconnect();

    if (this.container) {
      this.container.removeEventListener('mousemove', this.onPointerMove);
      this.container.removeEventListener('mouseleave', this.onPointerLeave);
    }

    const btnFutbol = document.getElementById('btn-mode-futbol');
    const btnFutsal = document.getElementById('btn-mode-futsal');
    const replayBtn = document.getElementById('biomech-replay-btn') || document.getElementById('biomech-trigger-shot-btn');
    if (btnFutbol && this.onFutbolClick) btnFutbol.removeEventListener('click', this.onFutbolClick);
    if (btnFutsal && this.onFutsalClick) btnFutsal.removeEventListener('click', this.onFutsalClick);
    if (replayBtn && this.onReplayClick) replayBtn.removeEventListener('click', this.onReplayClick);

    if (this.controls) {
      this.controls.dispose();
    }

    if (this.scene) {
      this.scene.traverse((object) => {
        if (object.geometry) {
          object.geometry.dispose();
        }
        if (object.material) {
          const disposeMaterial = (mat) => {
            Object.keys(mat).forEach((prop) => {
              const val = mat[prop];
              if (val && typeof val.dispose === 'function') {
                val.dispose();
              }
            });
            mat.dispose();
          };
          if (Array.isArray(object.material)) {
            object.material.forEach(disposeMaterial);
          } else {
            disposeMaterial(object.material);
          }
        }
      });
    }

    if (this.renderer) {
      this.renderer.dispose();
      if (this.canvas && this.canvas.parentNode) {
        this.canvas.parentNode.removeChild(this.canvas);
      }
    }
  }
}

// Inicializador para arranque global
export function initBiomech3D(targetEl) {
  const container = targetEl || document.getElementById('biomech-3d-mount') || document.getElementById('biomech-viewport');
  if (!container) return null;
  return new BiomechLab3D(container);
}
