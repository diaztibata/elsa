/**
 * AETHERIA — Main Application Coordinator & Visual Render Pipeline
 * Dual Canvas compositor, Bloom & Chromatic Aberration post-processing,
 * UI Glassmorphism bindings, 4K Starmap Exporter & Preset Orchestrator.
 */

document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const bgCanvas = document.getElementById('bg-canvas');
  const universeCanvas = document.getElementById('universe-canvas');
  const fxCanvas = document.getElementById('fx-canvas');
  const audioVizCanvas = document.getElementById('audio-viz-canvas');

  const bgCtx = bgCanvas.getContext('2d');
  const uniCtx = universeCanvas.getContext('2d');
  const fxCtx = fxCanvas.getContext('2d');
  const vizCtx = audioVizCanvas.getContext('2d');

  // Custom Cursor
  const cursorDot = document.getElementById('cursor-dot');
  const cursorGlow = document.getElementById('cursor-glow');

  // UI Panels
  const hudHeader = document.getElementById('hud-header');
  const toolDock = document.getElementById('tool-dock');
  const controlPanel = document.getElementById('control-panel');
  const hudFooter = document.getElementById('hud-footer');
  const welcomeModal = document.getElementById('welcome-modal');
  const snapshotModal = document.getElementById('snapshot-modal');
  const toast = document.getElementById('toast');

  // Application State
  const state = {
    isPaused: false,
    activeTool: 'brush', // 'brush', 'blackhole', 'pulsar', 'star', 'vortex', 'repulsor'
    currentTheme: 'nebula',
    isZenMode: false,
    isMouseDown: false,
    mousePos: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
    lastMousePos: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
    dragStartPos: { x: 0, y: 0 },
    isDragging: false,
    trailPersistence: 0.82,
    bloomIntensity: 1.4,
    particleSize: 1.5,
    chromaticAberration: true,
    renderVelocityLines: false,
    fps: 60,
    lastFrameTime: performance.now(),
    frameCount: 0
  };

  // Background Nebula Stars Cache
  const bgStars = [];
  function initBackgroundStars() {
    bgStars.length = 0;
    const count = 350;
    for (let i = 0; i < count; i++) {
      bgStars.push({
        x: Math.random() * window.innerWidth,
        y: Math.random() * window.innerHeight,
        size: Math.random() * 1.8 + 0.4,
        alpha: Math.random() * 0.7 + 0.3,
        twinkleSpeed: Math.random() * 0.03 + 0.01,
        phase: Math.random() * Math.PI * 2
      });
    }
  }

  function drawBackgroundStars() {
    bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);

    // Deep Space Radial Vignette
    const grad = bgCtx.createRadialGradient(
      bgCanvas.width / 2, bgCanvas.height / 2, 50,
      bgCanvas.width / 2, bgCanvas.height / 2, Math.max(bgCanvas.width, bgCanvas.height) * 0.8
    );
    grad.addColorStop(0, '#0c0f24');
    grad.addColorStop(0.6, '#05060f');
    grad.addColorStop(1, '#020205');
    bgCtx.fillStyle = grad;
    bgCtx.fillRect(0, 0, bgCanvas.width, bgCanvas.height);

    // Render twinkling stars
    const now = performance.now() * 0.001;
    for (let star of bgStars) {
      const twinkle = Math.sin(now * star.twinkleSpeed * 50 + star.phase) * 0.35 + 0.65;
      bgCtx.fillStyle = `rgba(255, 255, 255, ${star.alpha * twinkle})`;
      bgCtx.beginPath();
      bgCtx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      bgCtx.fill();
    }
  }

  // Handle Window Resize
  function handleResize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;

    [bgCanvas, universeCanvas, fxCanvas].forEach(c => {
      c.width = w * dpr;
      c.height = h * dpr;
      c.style.width = `${w}px`;
      c.style.height = `${h}px`;
      const ctx = c.getContext('2d');
      ctx.scale(dpr, dpr);
    });

    window.cosmicPhysics.resize(w, h);
    initBackgroundStars();
    drawBackgroundStars();
  }

  window.addEventListener('resize', handleResize);
  handleResize();

  // Toast Notification Helper
  let toastTimeout;
  function showToast(msg) {
    clearTimeout(toastTimeout);
    toast.textContent = msg;
    toast.classList.add('show');
    toastTimeout = setTimeout(() => {
      toast.classList.remove('show');
    }, 2800);
  }

  // =========================================================================
  // INTERACTIVE PRESETS
  // =========================================================================
  const presets = {
    andromedaMilkyway: () => {
      window.cosmicPhysics.setTheme('nebula');
      setThemeUI('nebula');
      window.cosmicPhysics.spawnGalaxyCollision();
      if (window.cosmicAudio) {
        window.cosmicAudio.setScale('lydianCosmic');
        document.getElementById('param-scale').value = 'lydianCosmic';
      }
      showToast('🌌 Simulación: Colisión de Galaxias Espirales iniciada');
    },
    solarHarmonicon: () => {
      window.cosmicPhysics.clearAll();
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;

      // Central Radiant Star
      const sun = window.cosmicPhysics.addBody(cx, cy, 'star');
      sun.mass = 5200;

      // Concentric Planetary Rings
      const rings = [
        { dist: 120, count: 450, speedFactor: 1.0 },
        { dist: 220, count: 650, speedFactor: 1.0 },
        { dist: 340, count: 900, speedFactor: 1.0 },
        { dist: 480, count: 1200, speedFactor: 1.0 }
      ];

      const theme = COLOR_THEMES[window.cosmicPhysics.currentThemeKey];
      let pIdx = 0;
      rings.forEach((ring, rIdx) => {
        const orbitalSpeed = Math.sqrt((window.cosmicPhysics.G * sun.mass) / ring.dist);
        for (let i = 0; i < ring.count; i++) {
          const p = window.cosmicPhysics.particles[pIdx++];
          if (!p) break;
          const theta = Math.random() * Math.PI * 2;
          const px = cx + Math.cos(theta) * (ring.dist + (Math.random() - 0.5) * 16);
          const py = cy + Math.sin(theta) * (ring.dist + (Math.random() - 0.5) * 16);
          const vx = -Math.sin(theta) * orbitalSpeed + (Math.random() - 0.5) * 0.2;
          const vy = Math.cos(theta) * orbitalSpeed + (Math.random() - 0.5) * 0.2;

          const color = theme.dust[rIdx % theme.dust.length];
          p.spawn(px, py, vx, vy, color, 1.4, 0);
        }
      });

      if (window.cosmicAudio) {
        window.cosmicAudio.setScale('pentatonicMajor');
        document.getElementById('param-scale').value = 'pentatonicMajor';
      }
      showToast('☀️ Sistema Solar Armónico cargado');
    },
    blackHoleAccretion: () => {
      window.cosmicPhysics.clearAll();
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;

      const bh = window.cosmicPhysics.addBody(cx, cy, 'blackhole');
      bh.mass = 6500;

      // Dense relativistic accretion disk
      const count = 3200;
      const theme = COLOR_THEMES[window.cosmicPhysics.currentThemeKey];
      for (let i = 0; i < count; i++) {
        const p = window.cosmicPhysics.particles[i];
        if (!p) break;
        const dist = 38 + Math.pow(Math.random(), 2) * 240;
        const theta = Math.random() * Math.PI * 2;
        const px = cx + Math.cos(theta) * dist;
        const py = cy + Math.sin(theta) * dist;

        const speed = Math.sqrt((window.cosmicPhysics.G * bh.mass) / dist) * (1 + (Math.random() - 0.5) * 0.1);
        const vx = -Math.sin(theta) * speed;
        const vy = Math.cos(theta) * speed;

        p.spawn(px, py, vx, vy, theme.dust[i % theme.dust.length], 1.6, 0);
      }

      if (window.cosmicAudio) {
        window.cosmicAudio.setScale('deepSpaceDrone');
        document.getElementById('param-scale').value = 'deepSpaceDrone';
      }
      showToast('🌌 Singularidad Gargantúa & Disco de Acreción activo');
    },
    pulsarStorm: () => {
      window.cosmicPhysics.clearAll();
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;

      const p1 = window.cosmicPhysics.addBody(cx - 180, cy, 'pulsar');
      const p2 = window.cosmicPhysics.addBody(cx + 180, cy, 'pulsar');
      p1.mass = 3500;
      p2.mass = 3500;

      window.cosmicPhysics.setTheme('cyberpunk');
      setThemeUI('cyberpunk');

      // Swarm of accelerated cosmic dust
      const count = 3000;
      const theme = COLOR_THEMES['cyberpunk'];
      for (let i = 0; i < count; i++) {
        const p = window.cosmicPhysics.particles[i];
        if (!p) break;
        const px = cx + (Math.random() - 0.5) * 600;
        const py = cy + (Math.random() - 0.5) * 400;
        const vx = (Math.random() - 0.5) * 4;
        const vy = (Math.random() - 0.5) * 4;
        p.spawn(px, py, vx, vy, theme.dust[i % theme.dust.length], 1.5, 0);
      }

      if (window.cosmicAudio) {
        window.cosmicAudio.setScale('dorianNebula');
        document.getElementById('param-scale').value = 'dorianNebula';
      }
      showToast('💫 Tormenta de Púlsares Gemelos desatada');
    },
    zenMeditation: () => {
      window.cosmicPhysics.clearAll();
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;

      const vortex = window.cosmicPhysics.addBody(cx, cy, 'vortex');
      vortex.mass = 1600;

      window.cosmicPhysics.setTheme('bioluminescent');
      setThemeUI('bioluminescent');
      window.cosmicPhysics.friction = 0.996;
      document.getElementById('param-friction').value = 0.996;
      document.getElementById('val-friction').textContent = '0.996';

      const count = 2800;
      const theme = COLOR_THEMES['bioluminescent'];
      for (let i = 0; i < count; i++) {
        const p = window.cosmicPhysics.particles[i];
        if (!p) break;
        const angle = Math.random() * Math.PI * 2;
        const dist = 40 + Math.random() * 380;
        const px = cx + Math.cos(angle) * dist;
        const py = cy + Math.sin(angle) * dist;
        const speed = 0.8 + Math.random() * 1.2;
        const vx = -Math.sin(angle) * speed;
        const vy = Math.cos(angle) * speed;
        p.spawn(px, py, vx, vy, theme.dust[i % theme.dust.length], 1.8, 0);
      }

      if (window.cosmicAudio) {
        window.cosmicAudio.setScale('zenInsen');
        document.getElementById('param-scale').value = 'zenInsen';
      }
      showToast('🧘 Respiración Cósmica Zen activada');
    }
  };

  function setThemeUI(themeKey) {
    document.querySelectorAll('.theme-card').forEach(card => {
      card.classList.toggle('active', card.dataset.theme === themeKey);
    });
    const theme = COLOR_THEMES[themeKey];
    if (theme) {
      document.documentElement.style.setProperty('--accent-primary', theme.primary);
      document.documentElement.style.setProperty('--accent-secondary', theme.secondary);
      document.documentElement.style.setProperty('--accent-glow', `rgba(${hexToRgb(theme.primary)}, 0.35)`);
      document.documentElement.style.setProperty('--accent-glow-strong', `rgba(${hexToRgb(theme.primary)}, 0.7)`);
    }
  }

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    const num = parseInt(clean, 16);
    if (clean.length === 6) {
      return `${(num >> 16) & 255}, ${(num >> 8) & 255}, ${num & 255}`;
    }
    return '0, 242, 254';
  }

  // =========================================================================
  // MOUSE & TOUCH EVENT HANDLING
  // =========================================================================
  function updateCursorPos(e) {
    const x = e.clientX !== undefined ? e.clientX : (e.touches && e.touches[0] ? e.touches[0].clientX : state.mousePos.x);
    const y = e.clientY !== undefined ? e.clientY : (e.touches && e.touches[0] ? e.touches[0].clientY : state.mousePos.y);

    state.lastMousePos.x = state.mousePos.x;
    state.lastMousePos.y = state.mousePos.y;
    state.mousePos.x = x;
    state.mousePos.y = y;

    cursorDot.style.left = `${x}px`;
    cursorDot.style.top = `${y}px`;
    cursorGlow.style.left = `${x}px`;
    cursorGlow.style.top = `${y}px`;
  }

  window.addEventListener('mousemove', (e) => {
    updateCursorPos(e);
    if (state.isMouseDown && state.activeTool === 'brush') {
      const dx = state.mousePos.x - state.lastMousePos.x;
      const dy = state.mousePos.y - state.lastMousePos.y;
      window.cosmicPhysics.emitBrushStream(state.mousePos.x, state.mousePos.y, dx, dy, 6);
    }
  });

  window.addEventListener('mousedown', (e) => {
    if (e.target.closest('.glass-card') || e.target.closest('.modal-card')) return;
    state.isMouseDown = true;
    document.body.classList.add('cursor-active');
    updateCursorPos(e);

    const x = state.mousePos.x;
    const y = state.mousePos.y;

    if (state.activeTool === 'brush') {
      window.cosmicPhysics.emitBrushStream(x, y, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 24);
    } else {
      // Spawn celestial body tool
      window.cosmicPhysics.addBody(x, y, state.activeTool);
      showToast(`✦ ${state.activeTool.toUpperCase()} manifestado en el cosmos`);
    }
  });

  window.addEventListener('mouseup', () => {
    state.isMouseDown = false;
    document.body.classList.remove('cursor-active');
  });

  // Touch Support
  window.addEventListener('touchstart', (e) => {
    if (e.target.closest('.glass-card') || e.target.closest('.modal-card')) return;
    state.isMouseDown = true;
    updateCursorPos(e);
    const x = state.mousePos.x;
    const y = state.mousePos.y;
    if (state.activeTool === 'brush') {
      window.cosmicPhysics.emitBrushStream(x, y, 0, 0, 18);
    } else {
      window.cosmicPhysics.addBody(x, y, state.activeTool);
    }
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (e.target.closest('.glass-card') || e.target.closest('.modal-card')) return;
    updateCursorPos(e);
    if (state.isMouseDown && state.activeTool === 'brush') {
      const dx = state.mousePos.x - state.lastMousePos.x;
      const dy = state.mousePos.y - state.lastMousePos.y;
      window.cosmicPhysics.emitBrushStream(state.mousePos.x, state.mousePos.y, dx, dy, 5);
    }
  }, { passive: true });

  window.addEventListener('touchend', () => {
    state.isMouseDown = false;
  });

  // =========================================================================
  // KEYBOARD SHORTCUTS
  // =========================================================================
  window.addEventListener('keydown', (e) => {
    // Prevent default scrolling for space
    if (e.code === 'Space' && e.target.tagName !== 'INPUT') {
      e.preventDefault();
      state.isPaused = !state.isPaused;
      showToast(state.isPaused ? '⏸ Simulación en Pausa' : '▶ Simulación Reanudada');
    } else if (e.key === 'h' || e.key === 'H') {
      toggleZenMode();
    } else if (e.key === 's' || e.key === 'S') {
      window.cosmicPhysics.detonateSupernova(state.mousePos.x, state.mousePos.y);
      showToast('✦ ¡SUPERNOVA DETONADA!');
    } else if (e.key === 'g' || e.key === 'G') {
      window.cosmicPhysics.spawnGalaxy(state.mousePos.x, state.mousePos.y);
      showToast('🌌 Galaxia Espiral engendrada');
    } else if (e.key === 'm' || e.key === 'M') {
      const isMuted = window.cosmicAudio.toggleMute();
      document.getElementById('btn-audio-toggle').classList.toggle('active', !isMuted);
      showToast(isMuted ? '🔇 Audio Espacial Silenciado' : '🔊 Audio Espacial Activado');
    } else if (e.key === 'c' || e.key === 'C') {
      window.cosmicPhysics.clearAll();
      showToast('🗑️ Espacio purgado');
    } else if (e.key === 'i' || e.key === 'I') {
      window.cosmicPhysics.G = -window.cosmicPhysics.G;
      document.getElementById('param-gravity').value = Math.abs(window.cosmicPhysics.G);
      showToast(window.cosmicPhysics.G < 0 ? '🔄 Antigravedad Activada' : '🔄 Gravedad Normal');
    }
  });

  function toggleZenMode() {
    state.isZenMode = !state.isZenMode;
    document.body.classList.toggle('zen-mode', state.isZenMode);
    document.getElementById('btn-zen-mode').classList.toggle('active', state.isZenMode);
    showToast(state.isZenMode ? '🧘 Modo Zen Activo (Pulsa H para salir)' : '✨ Modo HUD Restaurado');
  }

  // =========================================================================
  // UI EVENT BINDINGS
  // =========================================================================

  // Welcome Enter Button
  document.getElementById('btn-enter-universe').addEventListener('click', async () => {
    await window.cosmicAudio.init();
    welcomeModal.classList.add('hidden');
    // Start with default galaxy
    presets.andromedaMilkyway();
  });

  // Tool buttons
  document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.activeTool = btn.dataset.tool;
      showToast(`Herramienta activa: ${btn.querySelector('span').textContent}`);
    });
  });

  // Top action buttons
  document.getElementById('btn-audio-toggle').addEventListener('click', () => {
    if (!window.cosmicAudio.isInitialized) window.cosmicAudio.init();
    const isMuted = window.cosmicAudio.toggleMute();
    document.getElementById('btn-audio-toggle').classList.toggle('active', !isMuted);
    document.getElementById('audio-indicator').classList.toggle('active', !isMuted);
    document.getElementById('audio-label').textContent = isMuted ? 'AUDIO MUDO' : 'SYNTH ACTIVO';
  });

  document.getElementById('btn-mic-toggle').addEventListener('click', async () => {
    const active = await window.cosmicAudio.toggleMicReactivity();
    document.getElementById('btn-mic-toggle').classList.toggle('active', active);
    showToast(active ? '🎙️ Micrófono reactivo activado' : '🎙️ Micrófono desconectado');
  });

  document.getElementById('btn-zen-mode').addEventListener('click', toggleZenMode);

  document.getElementById('btn-supernova').addEventListener('click', () => {
    window.cosmicPhysics.detonateSupernova(window.innerWidth / 2, window.innerHeight / 2);
    showToast('✦ ¡SUPERNOVA DETONADA!');
  });

  document.getElementById('btn-spawn-galaxy').addEventListener('click', () => {
    window.cosmicPhysics.spawnGalaxy();
    showToast('🌌 Galaxia Espiral engendrada');
  });

  document.getElementById('btn-spawn-collision').addEventListener('click', () => {
    presets.andromedaMilkyway();
  });

  document.getElementById('btn-invert-gravity').addEventListener('click', () => {
    window.cosmicPhysics.G = -window.cosmicPhysics.G;
    showToast(window.cosmicPhysics.G < 0 ? '🔄 Antigravedad Activada' : '🔄 Gravedad Normal');
  });

  document.getElementById('btn-clear-space').addEventListener('click', () => {
    window.cosmicPhysics.clearAll();
    showToast('🗑️ Espacio purgado');
  });

  // Panel Tabs Switcher
  document.querySelectorAll('.tab-btn').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      tab.classList.add('active');
      const target = document.getElementById(`tab-${tab.dataset.tab}`);
      if (target) target.classList.add('active');
    });
  });

  // Panel Minimize Button
  const btnTogglePanel = document.getElementById('btn-toggle-panel');
  btnTogglePanel.addEventListener('click', () => {
    controlPanel.classList.toggle('collapsed');
    btnTogglePanel.textContent = controlPanel.classList.contains('collapsed') ? '▶' : '◀';
  });

  // Physics Sliders
  const paramParticleCount = document.getElementById('param-particle-count');
  paramParticleCount.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    document.getElementById('val-particle-count').textContent = val.toLocaleString();
    window.cosmicPhysics.activeParticleCount = val;
  });

  const paramGravity = document.getElementById('param-gravity');
  paramGravity.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    document.getElementById('val-gravity').textContent = `${val.toFixed(1)}x`;
    window.cosmicPhysics.G = val;
  });

  const paramFriction = document.getElementById('param-friction');
  paramFriction.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    document.getElementById('val-friction').textContent = val.toFixed(3);
    window.cosmicPhysics.friction = val;
  });

  const paramTurbulence = document.getElementById('param-turbulence');
  paramTurbulence.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    document.getElementById('val-turbulence').textContent = val.toFixed(2);
    window.cosmicPhysics.turbulence = val;
  });

  // Time Scale Chips
  document.querySelectorAll('.chip-btn').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.chip-btn').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      const speed = parseFloat(chip.dataset.speed);
      window.cosmicPhysics.timeScale = speed;
      document.getElementById('val-time-scale').textContent = `${speed.toFixed(1)}x`;
    });
  });

  // Body Collision Toggle
  document.getElementById('param-body-collision').addEventListener('change', (e) => {
    window.cosmicPhysics.bodyCollisions = e.target.checked;
  });

  // Theme Swatches
  document.querySelectorAll('.theme-card').forEach(card => {
    card.addEventListener('click', () => {
      const themeKey = card.dataset.theme;
      window.cosmicPhysics.setTheme(themeKey);
      setThemeUI(themeKey);
      showToast(`Paleta cósmica: ${card.querySelector('span').textContent}`);
    });
  });

  // Visual Controls
  document.getElementById('param-trails').addEventListener('input', (e) => {
    state.trailPersistence = parseFloat(e.target.value);
    document.getElementById('val-trails').textContent = state.trailPersistence.toFixed(2);
  });

  document.getElementById('param-glow').addEventListener('input', (e) => {
    state.bloomIntensity = parseFloat(e.target.value);
    document.getElementById('val-glow').textContent = `${state.bloomIntensity.toFixed(1)}x`;
  });

  document.getElementById('param-particle-size').addEventListener('input', (e) => {
    state.particleSize = parseFloat(e.target.value);
    document.getElementById('val-particle-size').textContent = `${state.particleSize.toFixed(1)}px`;
    for (let p of window.cosmicPhysics.particles) {
      p.size = state.particleSize;
    }
  });

  document.getElementById('param-chromatic').addEventListener('change', (e) => {
    state.chromaticAberration = e.target.checked;
  });

  document.getElementById('param-velocity-lines').addEventListener('change', (e) => {
    state.renderVelocityLines = e.target.checked;
  });

  // Synth Controls
  document.getElementById('param-volume').addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    document.getElementById('val-volume').textContent = `${val}%`;
    window.cosmicAudio.setVolume(val / 100);
  });

  document.getElementById('param-scale').addEventListener('change', (e) => {
    const scale = window.cosmicAudio.setScale(e.target.value);
    if (scale) {
      document.getElementById('stat-chord').textContent = scale.root;
      showToast(`Escala Armónica: ${scale.name}`);
    }
  });

  document.getElementById('param-reverb').addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    document.getElementById('val-reverb').textContent = `${val}%`;
    window.cosmicAudio.setReverbLevel(val / 100);
  });

  document.getElementById('param-arp-speed').addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    document.getElementById('val-arp-speed').textContent = `${val} BPM`;
    window.cosmicAudio.setBpm(val);
  });

  document.getElementById('param-physics-sound').addEventListener('change', (e) => {
    window.cosmicAudio.physicsSoundEnabled = e.target.checked;
  });

  document.getElementById('param-binaural-drone').addEventListener('change', (e) => {
    window.cosmicAudio.toggleBinauralDrone(e.target.checked);
  });

  // Presets Click Handlers
  document.querySelectorAll('.preset-item').forEach(item => {
    item.addEventListener('click', () => {
      const presetKey = item.dataset.preset;
      if (presets[presetKey]) {
        presets[presetKey]();
      }
    });
  });

  // Snapshot 4K Exporter
  const btnSnapshot = document.getElementById('btn-snapshot');
  const imgPreview = document.getElementById('snapshot-img-preview');
  let snapshotDataUrl = '';

  btnSnapshot.addEventListener('click', () => {
    // Generate combined snapshot canvas with watermark
    const captureCanvas = document.createElement('canvas');
    captureCanvas.width = universeCanvas.width;
    captureCanvas.height = universeCanvas.height;
    const cCtx = captureCanvas.getContext('2d');

    // Draw background, particles, and celestial fx
    cCtx.drawImage(bgCanvas, 0, 0);
    cCtx.drawImage(universeCanvas, 0, 0);
    cCtx.drawImage(fxCanvas, 0, 0);

    // Aesthetic Watermark & Postcard Stamp
    cCtx.save();
    cCtx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    cCtx.font = 'bold 20px "Space Grotesk", monospace';
    cCtx.fillText('AETHERIA • COSMIC MULTIVERSE', 40, captureCanvas.height - 60);

    cCtx.font = '14px "Space Grotesk", monospace';
    cCtx.fillStyle = 'rgba(0, 242, 254, 0.9)';
    const dateStr = new Date().toLocaleDateString('es-ES', { year: 'numeric', month: 'short', day: 'numeric' });
    cCtx.fillText(`COSMIC HARMONICS • SEED #${Math.floor(Math.random() * 899999 + 100000)} • ${dateStr}`, 40, captureCanvas.height - 35);
    cCtx.restore();

    snapshotDataUrl = captureCanvas.toDataURL('image/png');
    imgPreview.src = snapshotDataUrl;
    snapshotModal.classList.remove('hidden');
  });

  const closeSnapshot = () => snapshotModal.classList.add('hidden');
  document.getElementById('btn-close-snapshot').addEventListener('click', closeSnapshot);
  document.getElementById('btn-close-snapshot-2').addEventListener('click', closeSnapshot);

  document.getElementById('btn-download-snapshot').addEventListener('click', () => {
    const a = document.createElement('a');
    a.href = snapshotDataUrl;
    a.download = `Aetheria_Cosmos_${Date.now()}.png`;
    a.click();
    showToast('✦ Starmap 4K descargado con éxito');
  });

  // =========================================================================
  // RENDER LOOP PIPELINE
  // =========================================================================
  function renderAudioVisualizer() {
    const data = window.cosmicAudio.getSpectrumData();
    vizCtx.clearRect(0, 0, audioVizCanvas.width, audioVizCanvas.height);
    if (!data) return;

    const barCount = 20;
    const barWidth = (audioVizCanvas.width / barCount) - 2;
    const theme = COLOR_THEMES[window.cosmicPhysics.currentThemeKey];

    for (let i = 0; i < barCount; i++) {
      const val = data[i * 1.5] || 0;
      const barHeight = (val / 255) * (audioVizCanvas.height - 4);
      
      vizCtx.fillStyle = i % 2 === 0 ? theme.primary : theme.secondary;
      vizCtx.shadowColor = theme.primary;
      vizCtx.shadowBlur = 6;
      vizCtx.fillRect(i * (barWidth + 2), audioVizCanvas.height - barHeight, barWidth, barHeight);
    }
  }

  function render() {
    const now = performance.now();
    state.frameCount++;

    // Calculate FPS
    if (now - state.lastFrameTime >= 500) {
      state.fps = Math.round((state.frameCount * 1000) / (now - state.lastFrameTime));
      document.getElementById('stat-fps').textContent = state.fps;
      state.frameCount = 0;
      state.lastFrameTime = now;
      
      // Update Footer Stats
      document.getElementById('stat-bodies').textContent = window.cosmicPhysics.celestialBodies.length;
      document.getElementById('stat-energy').textContent = `${(window.cosmicPhysics.totalKineticEnergy * 0.1).toFixed(1)} kJ`;
    }

    if (!state.isPaused) {
      window.cosmicPhysics.update();
    }

    // --- 1. Render Particles Canvas with Trail Persistence ---
    uniCtx.save();
    // Fade out trail using trailPersistence
    uniCtx.globalCompositeOperation = 'destination-out';
    uniCtx.fillStyle = `rgba(0, 0, 0, ${1.0 - state.trailPersistence})`;
    uniCtx.fillRect(0, 0, universeCanvas.width, universeCanvas.height);

    // Render Particles in 'lighter' additive blend mode for hyper-glow
    uniCtx.globalCompositeOperation = 'lighter';
    const particles = window.cosmicPhysics.particles;
    for (let i = 0; i < particles.length; i++) {
      particles[i].draw(uniCtx, state.renderVelocityLines);
    }
    uniCtx.restore();

    // --- 2. Render FX Canvas (Celestial Bodies & Shockwaves) ---
    fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    const theme = COLOR_THEMES[window.cosmicPhysics.currentThemeKey];

    for (let body of window.cosmicPhysics.celestialBodies) {
      body.draw(fxCtx, theme);
    }

    for (let sw of window.cosmicPhysics.shockwaves) {
      sw.draw(fxCtx);
    }

    // --- 3. Render Header Audio Visualizer ---
    renderAudioVisualizer();

    requestAnimationFrame(render);
  }

  // Kick off render loop
  requestAnimationFrame(render);
});
