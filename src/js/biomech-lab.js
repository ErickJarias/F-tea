/* ==========================================================================
   FÚTEA — LAB DE VISIÓN COMPUTACIONAL, CINEMÁTICA & BALÍSTICA (2026)
   Simulador Balístico Interactivo: Shot Tracer 3D, Efecto Magnus, Goal Matrix
   Modo Gamificado: "Desafío Francotirador FÚTEA" (5 Tiros con Puntaje y Récord)
   ========================================================================== */

export class BiomechBallisticsLab {
  constructor() {
    this.container = document.getElementById('biomech-viewport');
    if (!this.container) return;

    this.mode = 'futbol'; // 'futbol' | 'futsal'
    this.shotPosition = 'freekick'; // 'freekick' (24m), 'box' (16m), 'penalty' (11m)
    this.speed = 98; // km/h
    this.spin = 480; // RPM
    this.isFlying = false;
    this.ballProgress = 0;
    this.animFrameId = null;
    this.selectedSector = null;

    // Estado del Juego FÚTEA PLAY (Desafío 5 Tiros)
    this.currentShot = 1;
    this.maxShots = 5;
    this.totalScore = 0;
    this.lastShotScore = 0;
    this.soundEnabled = true;
    this.audioCtx = null;
    this.hasFinishedGame = false;
    this.isDemoShot = false;

    // Configuraciones por disciplina
    this.config = {
      futbol: {
        title: 'FÚTBOL CAMPO (11 VS 11)',
        gesture: 'GOLPEO DE EMPEINE TOTAL & CURVA MAGNUS',
        speedDef: 98,
        speedRange: [60, 130],
        spinDef: 480,
        spinRange: [0, 650],
        contactTime: '12.4 ms',
        contactSub: 'Zona: Empeine medio • Deformación 18%',
        surface: 'Césped Natural (Taches FG)',
        surfaceSub: 'Tracción: 0.88 µ • Penetración y Torsión',
        footwearTag: 'TACHES FG CÓNICOS',
        colorMain: '#00F0FF',
        colorSec: '#00FF87',
        targetSector: 'top-right'
      },
      futsal: {
        title: 'FÚTBOL DE SALÓN (MICROFÚTBOL)',
        gesture: 'PUNTERAZO SECO & IMPACTO EN ESPACIO REDUCIDO',
        speedDef: 112,
        speedRange: [70, 140],
        spinDef: 45,
        spinRange: [0, 200],
        contactTime: '4.2 ms',
        contactSub: 'Zona: Puntera rígida • Transferencia 94%',
        surface: 'Tabloncillo / Coliseo (Suela Lisa IN)',
        surfaceSub: 'Fricción: 1.15 µ • Freno Instantáneo',
        footwearTag: 'GOMA VULCANIZADA IN',
        colorMain: '#FF2A54',
        colorSec: '#FFB800',
        targetSector: 'low-right'
      }
    };

    // Coordenadas de posiciones de disparo en el SVG isométrico
    this.positions = {
      freekick: { x: 380, y: 390, dist: 24, label: 'Tiro Libre (24m)' },
      box: { x: 380, y: 340, dist: 16, label: 'Borde de Área (16m)' },
      penalty: { x: 380, y: 300, dist: 11, label: 'Punto Penal (11m)' }
    };

    // Coordenadas de los 9 sectores de la portería en el SVG isométrico
    this.goalSectors = {
      'top-left': { x: 275, y: 135, name: 'Escuadra Izquierda', xG: '0.91', desc: 'Imparable para el arquero', basePts: 1000 },
      'top-center': { x: 380, y: 135, name: 'Travesaño Superior', xG: '0.64', desc: 'Potencia central alta', basePts: 600 },
      'top-right': { x: 485, y: 135, name: 'Escuadra Derecha (Golazo)', xG: '0.94', desc: 'Ángulo superior ciego', basePts: 1000 },
      'mid-left': { x: 275, y: 165, name: 'Poste Medio Izquierdo', xG: '0.78', desc: 'Altura media lateral', basePts: 750 },
      'mid-center': { x: 380, y: 165, name: 'Centro de Portería', xG: '0.35', desc: 'Fácil bloqueo frontal', basePts: 200 },
      'mid-right': { x: 485, y: 165, name: 'Poste Medio Derecho', xG: '0.80', desc: 'Altura media lateral', basePts: 750 },
      'low-left': { x: 275, y: 200, name: 'Base Poste Izquierdo', xG: '0.86', desc: 'Rastrero pegado al palo', basePts: 500 },
      'low-center': { x: 380, y: 200, name: 'Piso Central', xG: '0.42', desc: 'Rebote de piernas', basePts: 200 },
      'low-right': { x: 485, y: 200, name: 'Base Poste Derecho (Láser)', xG: '0.89', desc: 'Rasante de máxima velocidad', basePts: 500 }
    };

    this.initDOM();
    this.setupEvents();
    this.applyMode('futbol', true);
    this.updateBallistics();
    this.updateGameHUD();
    this.resetBallToStart();
    this.startLoop();
  }

  initDOM() {
    this.svgPath = document.getElementById('tracer-curve');
    this.svgBall = document.getElementById('tracer-ball');
    this.svgPlayer = document.getElementById('tracer-player-group');
    this.shockwave = document.getElementById('tracer-impact-ring');
    this.goalNet = document.getElementById('tracer-goal-net');

    // Sliders
    this.sliderSpeed = document.getElementById('slider-speed');
    this.sliderSpin = document.getElementById('slider-spin');
    this.labelSpeed = document.getElementById('slider-val-speed');
    this.labelSpin = document.getElementById('slider-val-spin');

    // Telemetría HUD
    this.hudSpeed = document.getElementById('bio-val-speed');
    this.hudContact = document.getElementById('bio-val-contact');
    this.hudContactSub = document.getElementById('bio-val-contact-sub');
    this.hudSpin = document.getElementById('bio-val-spin');
    this.hudSpinSub = document.getElementById('bio-val-spin-sub');
    this.hudSurface = document.getElementById('bio-val-surface');
    this.hudSurfaceSub = document.getElementById('bio-val-surface-sub');
    this.hudPowerBar = document.getElementById('bio-val-bar');
    this.gestureTag = document.getElementById('biomech-gesture-tag');

    // Target Matrix
    this.matrixCells = document.querySelectorAll('.target-matrix-cell');
    this.matrixXG = document.getElementById('matrix-xg-val');
    this.matrixFlightTime = document.getElementById('matrix-flight-time');
    this.matrixZoneLabel = document.getElementById('matrix-zone-label');

    // Elementos del Minijuego Gamificado
    this.gameShotCounter = document.getElementById('game-shot-counter');
    this.gameLiveScore = document.getElementById('game-live-score');
    this.gameSoundToggle = document.getElementById('game-sound-toggle');
    this.floatingContainer = document.getElementById('floating-score-container');
    this.gameResultOverlay = document.getElementById('game-result-overlay');
    this.gameFinalScoreVal = document.getElementById('game-final-score-val');
    this.gameFinalRankBadge = document.getElementById('game-final-rank-badge');
    this.gameFinalDesc = document.getElementById('game-final-desc');
    this.gameRestartBtn = document.getElementById('game-restart-btn');
    this.gameShareWaBtn = document.getElementById('game-share-wa-btn');
    this.gameSidebarScore = document.getElementById('game-sidebar-score');
    this.gameHudLastPoints = document.getElementById('game-hud-last-points');
    this.gameShotsIndicators = document.getElementById('game-shots-indicators');
    this.gameBtnText = document.getElementById('game-btn-text');
  }

  /* ==========================================================================
     SINTETIZADOR DE AUDIO HIFI CON WEB AUDIO API (0 Dependencias Externas)
     ========================================================================== */
  initAudio() {
    if (!this.soundEnabled) return;
    try {
      if (!this.audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
          this.audioCtx = new AudioContextClass();
        }
      }
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume();
      }
    } catch (e) {
      console.warn('AudioContext init error:', e);
    }
  }

  playKickSound() {
    if (!this.soundEnabled || !this.audioCtx) return;
    try {
      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(170, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.13);

      gain.gain.setValueAtTime(0.45, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.15);
    } catch (e) {}
  }

  playImpactSound(sectorKey) {
    if (!this.soundEnabled || !this.audioCtx) return;
    try {
      const ctx = this.audioCtx;
      const now = ctx.currentTime;

      // Sonido metálico de travesaño / poste
      if (sectorKey === 'top-center' || sectorKey === 'mid-left' || sectorKey === 'mid-right') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(840, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.2);

        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.22);
      } else {
        // Tono armónico de gol en red neón
        const notes = sectorKey.includes('top') ? [587.33, 880] : [523.25, 659.25];
        notes.forEach((freq, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + idx * 0.08);
          gain.gain.setValueAtTime(0.28, now + idx * 0.08);
          gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.26);

          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + idx * 0.08);
          osc.stop(now + idx * 0.08 + 0.26);
        });
      }
    } catch (e) {}
  }

  playFanfareSound() {
    if (!this.soundEnabled || !this.audioCtx) return;
    try {
      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const arpeggio = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      arpeggio.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.1);
        gain.gain.setValueAtTime(0.3, now + idx * 0.1);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.1 + 0.35);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.1);
        osc.stop(now + idx * 0.1 + 0.35);
      });
    } catch (e) {}
  }

  setupEvents() {
    // Alternar Disciplina
    const btnFutbol = document.getElementById('btn-mode-futbol');
    const btnFutsal = document.getElementById('btn-mode-futsal');
    if (btnFutbol) btnFutbol.addEventListener('click', () => this.applyMode('futbol', false));
    if (btnFutsal) btnFutsal.addEventListener('click', () => this.applyMode('futsal', false));

    // Botones de Posición de Disparo en Cancha
    const posBtns = document.querySelectorAll('[data-shot-pos]');
    posBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        posBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.shotPosition = btn.getAttribute('data-shot-pos');
        this.updateBallistics();
        this.resetBallToStart();
      });
    });

    // Sliders en Tiempo Real
    if (this.sliderSpeed) {
      this.sliderSpeed.addEventListener('input', (e) => {
        this.speed = parseInt(e.target.value);
        if (this.labelSpeed) this.labelSpeed.textContent = `${this.speed} km/h`;
        this.selectedSector = null; // Re-evaluar sector según física
        this.updateBallistics();
      });
    }

    if (this.sliderSpin) {
      this.sliderSpin.addEventListener('input', (e) => {
        this.spin = parseInt(e.target.value);
        if (this.labelSpin) this.labelSpin.textContent = `${this.spin} RPM`;
        this.selectedSector = null;
        this.updateBallistics();
      });
    }

    // Botón Disparar Remate (Patear)
    const shotBtn = document.getElementById('biomech-trigger-shot-btn');
    if (shotBtn) {
      shotBtn.addEventListener('click', () => {
        if (this.hasFinishedGame) {
          this.finishRound();
        } else {
          this.triggerShot(false);
        }
      });
    }

    // Clics directos en la matriz de portería 3x3
    this.matrixCells.forEach((cell) => {
      cell.addEventListener('click', () => {
        const sector = cell.getAttribute('data-sector');
        this.adjustSlidersForSector(sector);
      });
    });

    // Control de Audio (Mute / Unmute)
    if (this.gameSoundToggle) {
      this.gameSoundToggle.addEventListener('click', (e) => {
        e.stopPropagation();
        this.soundEnabled = !this.soundEnabled;
        const soundOnSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
        const soundOffSvg = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`;
        this.gameSoundToggle.innerHTML = this.soundEnabled ? soundOnSvg : soundOffSvg;
        this.gameSoundToggle.title = this.soundEnabled ? 'Silenciar Sonido' : 'Activar Sonido';
        if (this.soundEnabled) this.initAudio();
      });
    }

    // Botón de Reiniciar Tanda
    if (this.gameRestartBtn) {
      this.gameRestartBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.restartGame();
      });
    }
  }

  applyMode(mode, isInitial = false) {
    this.mode = mode;
    const c = this.config[mode];

    this.speed = c.speedDef;
    this.spin = c.spinDef;
    this.selectedSector = null;

    if (this.sliderSpeed) {
      this.sliderSpeed.min = c.speedRange[0];
      this.sliderSpeed.max = c.speedRange[1];
      this.sliderSpeed.value = this.speed;
    }
    if (this.labelSpeed) this.labelSpeed.textContent = `${this.speed} km/h`;

    if (this.sliderSpin) {
      this.sliderSpin.min = c.spinRange[0];
      this.sliderSpin.max = c.spinRange[1];
      this.sliderSpin.value = this.spin;
    }
    if (this.labelSpin) this.labelSpin.textContent = `${this.spin} RPM`;

    // Actualizar estilos activos de botones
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

    // Actualizar modo visual en viewport
    if (this.container) {
      this.container.classList.toggle('mode-futbol-active', mode === 'futbol');
      this.container.classList.toggle('mode-futsal-active', mode === 'futsal');
    }

    this.updateBallistics();
    this.resetBallToStart();
  }

  updateBallistics() {
    const c = this.config[this.mode];
    const start = this.positions[this.shotPosition];

    // Determinar sector objetivo en base a física o selección directa
    let targetKey = this.selectedSector;
    if (!targetKey) {
      if (this.mode === 'futbol') {
        if (this.spin > 400) targetKey = 'top-right';
        else if (this.spin > 220) targetKey = 'mid-right';
        else if (this.speed > 105) targetKey = 'top-center';
        else targetKey = 'mid-center';
      } else {
        if (this.speed > 115) targetKey = 'low-right';
        else if (this.speed > 95) targetKey = 'low-left';
        else targetKey = 'low-center';
      }
    }

    this.activeSectorKey = targetKey;
    this.activeSector = this.goalSectors[targetKey] || this.goalSectors['top-right'];
    const target = this.activeSector;

    // Cálculo aerodinámico de la trayectoria balística
    const magnusCurvature = (this.spin / 600) * 85; 
    const apexHeight = this.mode === 'futbol' 
      ? 180 - (this.speed / 120) * 45 
      : 230 - (this.speed / 120) * 15;

    // Inclinación lateral de la comba según sector
    const isLeft = targetKey.includes('left');
    const isRight = targetKey.includes('right');
    const lateralSign = isLeft ? -1 : (isRight ? 1 : 0);

    // Coordenadas Bezier Cúbica en la cancha isométrica
    const cp1X = start.x + (this.mode === 'futbol' ? magnusCurvature * 0.4 * lateralSign : 0);
    const cp1Y = (start.y + apexHeight) * 0.55;

    const cp2X = target.x + (this.mode === 'futbol' ? -magnusCurvature * 0.3 * lateralSign : 0);
    const cp2Y = target.y + 40;

    this.pathString = `M ${start.x} ${start.y} C ${cp1X} ${cp1Y}, ${cp2X} ${cp2Y}, ${target.x} ${target.y}`;

    if (this.svgPath) {
      this.svgPath.setAttribute('d', this.pathString);
      this.svgPath.setAttribute('stroke', this.mode === 'futbol' ? '#00F0FF' : '#FF2A54');
    }

    // Posición del pateador
    if (this.svgPlayer) {
      this.svgPlayer.setAttribute('transform', `translate(${start.x - 45}, ${start.y - 75})`);
    }

    // Cálculos de Telemetría Real
    const speedMs = (this.speed * 1000) / 3600;
    const flightSeconds = (start.dist / speedMs).toFixed(2);
    const kineticEnergy = Math.round(0.5 * 0.43 * Math.pow(speedMs, 2)); // Balón 430g

    // Actualizar etiquetas HUD
    if (this.gestureTag) this.gestureTag.textContent = c.gesture;
    if (this.hudSpeed) this.hudSpeed.textContent = `${this.speed} km/h`;
    if (this.hudContact) this.hudContact.textContent = c.contactTime;
    if (this.hudContactSub) this.hudContactSub.textContent = c.contactSub;
    if (this.hudSpin) this.hudSpin.textContent = `${this.spin} RPM`;
    if (this.hudSpinSub) {
      this.hudSpinSub.textContent = this.spin > 250
        ? `Desviación Magnus: +${(this.spin * 0.0028).toFixed(1)}m al poste`
        : 'Trayectoria lineal sin curvatura';
    }
    if (this.hudSurface) this.hudSurface.textContent = c.surface;
    if (this.hudSurfaceSub) this.hudSurfaceSub.textContent = c.surfaceSub;

    if (this.hudPowerBar) {
      const pct = Math.min(Math.round((this.speed / 130) * 100), 100);
      this.hudPowerBar.style.width = `${pct}%`;
    }

    // Actualizar cuadrícula de portería activa
    this.matrixCells.forEach((cell) => {
      const s = cell.getAttribute('data-sector');
      cell.classList.toggle('active', s === targetKey);
    });

    if (this.matrixXG) this.matrixXG.textContent = `xG: ${target.xG}`;
    if (this.matrixFlightTime) this.matrixFlightTime.textContent = `${flightSeconds}s`;
    if (this.matrixZoneLabel) this.matrixZoneLabel.textContent = `${target.name} (${kineticEnergy} J)`;
  }

  adjustSlidersForSector(sectorKey) {
    this.selectedSector = sectorKey;
    if (sectorKey.startsWith('top')) {
      this.speed = sectorKey.includes('center') ? 118 : 102;
      this.spin = sectorKey.includes('left') ? 420 : (sectorKey.includes('right') ? 520 : 160);
    } else if (sectorKey.startsWith('low')) {
      this.speed = 115;
      this.spin = sectorKey.includes('center') ? 50 : 90;
    } else {
      this.speed = 92;
      this.spin = sectorKey.includes('center') ? 120 : 360;
    }

    if (this.sliderSpeed) this.sliderSpeed.value = this.speed;
    if (this.labelSpeed) this.labelSpeed.textContent = `${this.speed} km/h`;
    if (this.sliderSpin) this.sliderSpin.value = this.spin;
    if (this.labelSpin) this.labelSpin.textContent = `${this.spin} RPM`;

    this.updateBallistics();
    this.triggerShot(false);
  }

  resetBallToStart() {
    const start = this.positions[this.shotPosition];
    if (this.svgBall) {
      this.svgBall.setAttribute('cx', start.x);
      this.svgBall.setAttribute('cy', start.y);
      this.svgBall.setAttribute('r', '9');
    }
    this.ballProgress = 0;
  }

  /* ==========================================================================
     LÓGICA DEL MINIJUEGO: CÁLCULO DE PUNTOS Y RECONOCIMIENTO
     ========================================================================== */
  calculateShotPoints(targetKey) {
    const sector = this.goalSectors[targetKey] || this.goalSectors['top-right'];
    const basePoints = sector.basePts || 500;
    let label = sector.name;

    // Bonificación por velocidad supersónica
    let speedBonus = 0;
    if (this.speed >= 108) speedBonus = 250;
    else if (this.speed >= 98) speedBonus = 150;

    // Bonificación por efecto Magnus
    let spinBonus = 0;
    if (this.spin >= 480) spinBonus = 250;
    else if (this.spin >= 300) spinBonus = 120;

    const total = basePoints + speedBonus + spinBonus;
    return {
      total,
      basePoints,
      speedBonus,
      spinBonus,
      label
    };
  }

  showFloatingScore(scoreResult) {
    if (!this.floatingContainer) return;

    const notice = document.createElement('div');
    notice.className = 'floating-score-notice';

    let bonusTag = '';
    if (scoreResult.speedBonus > 0 || scoreResult.spinBonus > 0) {
      bonusTag = ` • +${scoreResult.speedBonus + scoreResult.spinBonus} Bono Telemetría`;
    }

    notice.innerHTML = `
      <span class="floating-score-val">+${scoreResult.total} PTS</span>
      <span class="floating-score-sub">${scoreResult.label}${bonusTag}</span>
    `;

    this.floatingContainer.appendChild(notice);

    setTimeout(() => {
      if (notice && notice.parentNode) {
        notice.remove();
      }
    }, 1600);
  }

  updateGameHUD() {
    const shotNum = Math.min(this.currentShot, this.maxShots);

    // Marcador superior
    if (this.gameShotCounter) {
      this.gameShotCounter.textContent = `TIRO ${shotNum} / ${this.maxShots}`;
    }
    if (this.gameLiveScore) {
      this.gameLiveScore.textContent = `${this.totalScore.toLocaleString()} PTS`;
    }

    // Sidebar HUD
    if (this.gameSidebarScore) {
      this.gameSidebarScore.textContent = `${this.totalScore.toLocaleString()} PTS`;
    }
    if (this.gameHudLastPoints && this.lastShotScore > 0) {
      this.gameHudLastPoints.textContent = `+${this.lastShotScore} PTS`;
    }

    // Indicadores de bolitas
    const dots = document.querySelectorAll('.game-shot-dot');
    dots.forEach((dot, idx) => {
      dot.classList.remove('active', 'done');
      if (idx < this.currentShot - 1) {
        dot.classList.add('done');
      } else if (idx === this.currentShot - 1) {
        dot.classList.add('active');
      }
    });

    // Texto del botón patear
    if (this.gameBtnText) {
      const ballSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: -3px; margin-right: 6px;"><circle cx="12" cy="12" r="10"/><path d="m4.93 4.93 4.24 4.24"/><path d="m14.83 9.17 4.24-4.24"/><path d="m14.83 14.83 4.24 4.24"/><path d="m9.17 14.83-4.24 4.24"/><circle cx="12" cy="12" r="3"/></svg>`;
      const flagSvg = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: -3px; margin-right: 6px;"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>`;
      if (this.currentShot <= this.maxShots) {
        this.gameBtnText.innerHTML = `${ballSvg}¡PATEAR AHORA! (Tiro ${this.currentShot}/${this.maxShots})`;
      } else {
        this.gameBtnText.innerHTML = `${flagSvg}VER RESULTADO FINAL`;
      }
    }
  }

  finishRound() {
    this.hasFinishedGame = true;
    this.playFanfareSound();

    let rankIcon = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#cd7f32" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: -4px; margin-right: 6px;"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>`;
    let rankTitle = 'SEMILLERO EN FORMACIÓN';
    let rankDesc = '¡Buen ensayo balístico! Eleva la velocidad sobre 100 km/h y apunta a las esquinas superiores para alcanzar el puntaje de honor.';

    if (this.totalScore >= 3800) {
      rankIcon = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--gold-cyber, #ffd700)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: -4px; margin-right: 6px;"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.45 1-1 1H7.5c-.83 0-1.5.67-1.5 1.5s.67 1.5 1.5 1.5h9c.83 0 1.5-.67 1.5-1.5s-.67-1.5-1.5-1.5H15c-.55 0-1-.45-1-1v-2.34"/><path d="M6 4h12v6c0 3.31-2.69 6-6 6s-6-2.69-6-6V4z"/></svg>`;
      rankTitle = 'CRACK DE ÉLITE CATATUMBO';
      rankDesc = '¡Precisión quirúrgica legendaria! Has dominado la física del remate con comba aerodinámica y velocidad terminal de nivel profesional.';
    } else if (this.totalScore >= 2400) {
      rankIcon = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--tech-cyan, #00f0ff)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: -4px; margin-right: 6px;"><circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/></svg>`;
      rankTitle = 'ESPECIALISTA DE BALÓN PARADO';
      rankDesc = '¡Gran pegada y trayectoria depurada! Con un ajuste fino en el efecto Magnus tus disparos serán imparables en cualquier torneo.';
    }

    if (this.gameFinalScoreVal) {
      this.gameFinalScoreVal.textContent = `${this.totalScore.toLocaleString()} PTS`;
    }
    if (this.gameFinalRankBadge) {
      this.gameFinalRankBadge.innerHTML = `${rankIcon}<span>${rankTitle}</span>`;
    }
    if (this.gameFinalDesc) {
      this.gameFinalDesc.textContent = rankDesc;
    }

    if (this.gameShareWaBtn) {
      const waMsg = encodeURIComponent(
        `¡Acabo de lograr ${this.totalScore.toLocaleString()} PTS en el Desafío Francotirador de FÚTEA! Rango: ${rankTitle}. ¿Puedes superar mi tiro balístico? Pruébalo en https://futea.co/#biomechanic-lab`
      );
      this.gameShareWaBtn.href = `https://wa.me/?text=${waMsg}`;
    }

    if (this.gameResultOverlay) {
      this.gameResultOverlay.style.display = 'flex';
    }
  }

  restartGame() {
    this.currentShot = 1;
    this.totalScore = 0;
    this.lastShotScore = 0;
    this.hasFinishedGame = false;
    this.isFlying = false;

    if (this.gameResultOverlay) {
      this.gameResultOverlay.style.display = 'none';
    }
    if (this.gameHudLastPoints) {
      this.gameHudLastPoints.textContent = '+0 PTS';
    }

    this.updateGameHUD();
    this.resetBallToStart();
  }

  triggerShot(isDemo = false) {
    if (this.isFlying && !isDemo) return;
    if (this.hasFinishedGame && !isDemo) {
      this.finishRound();
      return;
    }

    this.isDemoShot = isDemo;
    this.isFlying = true;
    this.ballProgress = 0;

    // Inicializar Audio y reproducir patada
    if (!isDemo) {
      this.initAudio();
      this.playKickSound();
    }

    // Onda de choque en el pie
    if (this.shockwave) {
      const start = this.positions[this.shotPosition];
      this.shockwave.setAttribute('cx', start.x);
      this.shockwave.setAttribute('cy', start.y);
      this.shockwave.classList.remove('animate');
      void this.shockwave.offsetWidth; // Forzar reflow
      this.shockwave.classList.add('animate');
    }

    // Sacudida en la red de la portería
    if (this.goalNet) {
      this.goalNet.classList.remove('net-shake');
    }
  }

  startLoop() {
    const render = () => {
      if (this.isFlying && this.svgPath && this.svgBall) {
        this.ballProgress += 0.038;

        if (this.ballProgress >= 1.0) {
          this.ballProgress = 1.0;
          this.isFlying = false;

          // Vibración en la red al meter gol
          if (this.goalNet) {
            this.goalNet.classList.add('net-shake');
          }

          // Procesar puntaje si no es un tiro de demo
          if (!this.isDemoShot) {
            const targetKey = this.activeSectorKey || 'top-right';
            this.playImpactSound(targetKey);

            const scoreRes = this.calculateShotPoints(targetKey);
            this.totalScore += scoreRes.total;
            this.lastShotScore = scoreRes.total;
            this.showFloatingScore(scoreRes);

            this.currentShot++;
            this.updateGameHUD();

            if (this.currentShot > this.maxShots) {
              setTimeout(() => {
                this.finishRound();
              }, 950);
            } else {
              // Devolver el balón al pie del pateador tras 1.8s
              setTimeout(() => {
                if (!this.isFlying && !this.hasFinishedGame) {
                  this.resetBallToStart();
                }
              }, 1800);
            }
          }
        }

        const pathLength = this.svgPath.getTotalLength();
        const pt = this.svgPath.getPointAtLength(this.ballProgress * pathLength);
        this.svgBall.setAttribute('cx', pt.x);
        this.svgBall.setAttribute('cy', pt.y);

        // Efecto de perspectiva (el balón se achica conforme viaja al fondo)
        const scale = 1.0 - this.ballProgress * 0.45;
        this.svgBall.setAttribute('r', (9 * scale).toFixed(1));
      }

      this.animFrameId = requestAnimationFrame(render);
    };

    render();
  }

  destroy() {
    if (this.animFrameId) cancelAnimationFrame(this.animFrameId);
    if (this.audioCtx) {
      try { this.audioCtx.close(); } catch (e) {}
    }
  }
}

// Inicializador para main.js
export function initBiomechLab() {
  const container = document.getElementById('biomech-viewport');
  if (!container) return null;
  return new BiomechBallisticsLab();
}
