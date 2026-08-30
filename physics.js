/**
 * AETHERIA — Cosmic Particle & Celestial Physics Engine
 * High-performance n-body gravitational attractor, Keplerian orbital mechanics,
 * relativistic singularities, vortex fields, particle pooling and fluid turbulence.
 */

// Global Celestial Colors by Theme
const COLOR_THEMES = {
  nebula: {
    primary: '#00f2fe',
    secondary: '#4facfe',
    accent: '#7f00ff',
    dust: [
      { r: 0, g: 242, b: 254 },
      { r: 79, g: 172, b: 254 },
      { r: 127, g: 0, b: 255 },
      { r: 255, g: 255, b: 255 }
    ]
  },
  cyberpunk: {
    primary: '#f355da',
    secondary: '#00f2fe',
    accent: '#ffe600',
    dust: [
      { r: 243, g: 85, b: 218 },
      { r: 0, g: 242, b: 254 },
      { r: 142, g: 45, b: 226 },
      { r: 255, g: 230, b: 0 }
    ]
  },
  bioluminescent: {
    primary: '#00f5a0',
    secondary: '#00d2ff',
    accent: '#00b0ff',
    dust: [
      { r: 0, g: 245, b: 160 },
      { r: 0, g: 210, b: 255 },
      { r: 0, g: 120, b: 220 },
      { r: 230, g: 255, b: 240 }
    ]
  },
  starfire: {
    primary: '#ffaa00',
    secondary: '#ff3366',
    accent: '#ff0033',
    dust: [
      { r: 255, g: 170, b: 0 },
      { r: 255, g: 51, b: 102 },
      { r: 255, g: 220, b: 120 },
      { r: 255, g: 0, b: 50 }
    ]
  },
  quantum: {
    primary: '#8e2de2',
    secondary: '#4a00e0',
    accent: '#00f2fe',
    dust: [
      { r: 142, g: 45, b: 226 },
      { r: 74, g: 0, b: 224 },
      { r: 220, g: 50, b: 255 },
      { r: 0, g: 242, b: 254 }
    ]
  },
  monochrome: {
    primary: '#ffffff',
    secondary: '#cbd5e1',
    accent: '#64748b',
    dust: [
      { r: 255, g: 255, b: 255 },
      { r: 203, g: 213, b: 225 },
      { r: 148, g: 163, b: 184 },
      { r: 240, g: 244, b: 255 }
    ]
  }
};

class Particle {
  constructor() {
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.ax = 0;
    this.ay = 0;
    this.mass = 1.0;
    this.size = 1.5;
    this.baseSize = 1.5;
    this.r = 0;
    this.g = 242;
    this.b = 254;
    this.alpha = 1.0;
    this.life = 1.0;
    this.decay = 0;
    this.active = false;
    this.trailLength = 4;
    this.history = [];
  }

  spawn(x, y, vx, vy, color, size = 1.5, decay = 0) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.ax = 0;
    this.ay = 0;
    this.r = color.r;
    this.g = color.g;
    this.b = color.b;
    this.size = size;
    this.baseSize = size;
    this.alpha = 0.85 + Math.random() * 0.15;
    this.life = 1.0;
    this.decay = decay;
    this.active = true;
    this.history = [{ x, y }];
  }

  update(friction, timeScale, turbulence) {
    if (!this.active) return;

    // Apply acceleration and timeScale
    this.vx += this.ax * timeScale;
    this.vy += this.ay * timeScale;

    // Fluid turbulence / Curl field
    if (turbulence > 0) {
      const angle = (Math.sin(this.x * 0.003) + Math.cos(this.y * 0.003)) * Math.PI * 2;
      this.vx += Math.cos(angle) * (turbulence * 0.12) * timeScale;
      this.vy += Math.sin(angle) * (turbulence * 0.12) * timeScale;
    }

    // Apply spatial friction
    this.vx *= Math.pow(friction, timeScale);
    this.vy *= Math.pow(friction, timeScale);

    // Speed clamping
    const speedSq = this.vx * this.vx + this.vy * this.vy;
    if (speedSq > 900) { // Max speed 30px/frame
      const factor = 30 / Math.sqrt(speedSq);
      this.vx *= factor;
      this.vy *= factor;
    }

    // Position integration
    this.x += this.vx * timeScale;
    this.y += this.vy * timeScale;

    // Reset acceleration for next frame
    this.ax = 0;
    this.ay = 0;

    // Update history trail
    this.history.push({ x: this.x, y: this.y });
    if (this.history.length > this.trailLength) {
      this.history.shift();
    }

    // Handle decay for transient particles
    if (this.decay > 0) {
      this.life -= this.decay * timeScale;
      if (this.life <= 0) {
        this.active = false;
      }
    }
  }

  draw(ctx, renderVelocityLines = false) {
    if (!this.active) return;

    const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
    const brightAlpha = Math.min(this.alpha * (this.life * 0.8 + 0.2) * (1 + speed * 0.08), 1.0);

    ctx.fillStyle = `rgba(${this.r}, ${this.g}, ${this.b}, ${brightAlpha})`;
    
    // Draw particle head
    const renderSize = Math.max(this.size * (speed > 4 ? 1.2 : 1), 0.8);
    ctx.beginPath();
    ctx.arc(this.x, this.y, renderSize, 0, Math.PI * 2);
    ctx.fill();

    // Draw velocity vector if enabled
    if (renderVelocityLines && speed > 0.5) {
      ctx.strokeStyle = `rgba(${this.r}, ${this.g}, ${this.b}, ${brightAlpha * 0.4})`;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(this.x, this.y);
      ctx.lineTo(this.x + this.vx * 3.5, this.y + this.vy * 3.5);
      ctx.stroke();
    }
  }
}

// Celestial Body (Black Hole, Star, Pulsar, Vortex, Repulsor)
class CelestialBody {
  constructor(x, y, type = 'blackhole') {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 0.3;
    this.vy = (Math.random() - 0.5) * 0.3;
    this.type = type;
    this.pulsePhase = Math.random() * Math.PI * 2;
    this.spinAngle = 0;
    this.active = true;
    this.setupProperties();
  }

  setupProperties() {
    switch (this.type) {
      case 'blackhole':
        this.mass = 4500;
        this.radius = 28;
        this.color = '#000000';
        this.glowColor = '#00f2fe';
        this.name = 'Singularidad Gravitacional';
        break;
      case 'pulsar':
        this.mass = 3200;
        this.radius = 22;
        this.color = '#ffffff';
        this.glowColor = '#f355da';
        this.name = 'Púlsar Magnético';
        break;
      case 'star':
        this.mass = 3800;
        this.radius = 26;
        this.color = '#fff6d6';
        this.glowColor = '#ffaa00';
        this.name = 'Estrella Radiante';
        break;
      case 'vortex':
        this.mass = 2800;
        this.radius = 32;
        this.color = '#05071a';
        this.glowColor = '#8e2de2';
        this.name = 'Vórtice Espiral';
        break;
      case 'repulsor':
        this.mass = -3500; // Negative mass for repulsion
        this.radius = 25;
        this.color = '#00f5a0';
        this.glowColor = '#00f5a0';
        this.name = 'Escudo Repulsor';
        break;
      default:
        this.mass = 3000;
        this.radius = 24;
        this.color = '#ffffff';
        this.glowColor = '#00f2fe';
    }
  }

  update(timeScale, bounds) {
    this.pulsePhase += 0.05 * timeScale;
    this.spinAngle += 0.03 * timeScale;

    // Movement & boundary bounce
    this.x += this.vx * timeScale;
    this.y += this.vy * timeScale;

    const pad = this.radius + 10;
    if (this.x < pad) { this.x = pad; this.vx = Math.abs(this.vx); }
    if (this.x > bounds.width - pad) { this.x = bounds.width - pad; this.vx = -Math.abs(this.vx); }
    if (this.y < pad) { this.y = pad; this.vy = Math.abs(this.vy); }
    if (this.y > bounds.height - pad) { this.y = bounds.height - pad; this.vy = -Math.abs(this.vy); }
  }

  draw(ctx, theme) {
    const pulse = Math.sin(this.pulsePhase) * 0.15 + 1.0;
    const currentRadius = this.radius * pulse;

    ctx.save();
    ctx.translate(this.x, this.y);

    if (this.type === 'blackhole') {
      // Accretion Disk Glow
      const grad = ctx.createRadialGradient(0, 0, this.radius * 0.8, 0, 0, this.radius * 2.8);
      grad.addColorStop(0, '#000000');
      grad.addColorStop(0.3, 'rgba(0, 242, 254, 0.8)');
      grad.addColorStop(0.6, 'rgba(142, 45, 226, 0.4)');
      grad.addColorStop(1, 'transparent');
      
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 2.8, 0, Math.PI * 2);
      ctx.fill();

      // Photon Sphere Ring
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.0;
      ctx.shadowColor = '#00f2fe';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius * 1.08, 0, Math.PI * 2);
      ctx.stroke();

      // Pure Void Event Horizon
      ctx.fillStyle = '#010206';
      ctx.shadowColor = 'transparent';
      ctx.beginPath();
      ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
      ctx.fill();

      // Relativistic Jets
      ctx.rotate(this.spinAngle);
      ctx.strokeStyle = 'rgba(0, 242, 254, 0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -this.radius * 3.5);
      ctx.lineTo(0, this.radius * 3.5);
      ctx.stroke();

    } else if (this.type === 'pulsar') {
      // Pulsar Beams
      ctx.rotate(this.spinAngle * 2.5);
      const beamGrad = ctx.createLinearGradient(0, -currentRadius * 4, 0, currentRadius * 4);
      beamGrad.addColorStop(0, 'transparent');
      beamGrad.addColorStop(0.4, 'rgba(243, 85, 218, 0.9)');
      beamGrad.addColorStop(0.5, '#ffffff');
      beamGrad.addColorStop(0.6, 'rgba(243, 85, 218, 0.9)');
      beamGrad.addColorStop(1, 'transparent');

      ctx.fillStyle = beamGrad;
      ctx.fillRect(-4, -currentRadius * 4, 8, currentRadius * 8);

      // Core
      ctx.shadowColor = '#f355da';
      ctx.shadowBlur = 25;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, currentRadius * 0.7, 0, Math.PI * 2);
      ctx.fill();

    } else if (this.type === 'star') {
      // Corona Glow
      const coronaGrad = ctx.createRadialGradient(0, 0, currentRadius * 0.5, 0, 0, currentRadius * 2.5);
      coronaGrad.addColorStop(0, '#ffffff');
      coronaGrad.addColorStop(0.3, 'rgba(255, 170, 0, 0.9)');
      coronaGrad.addColorStop(0.7, 'rgba(255, 51, 102, 0.4)');
      coronaGrad.addColorStop(1, 'transparent');

      ctx.fillStyle = coronaGrad;
      ctx.beginPath();
      ctx.arc(0, 0, currentRadius * 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Stellar Core
      ctx.shadowColor = '#ffaa00';
      ctx.shadowBlur = 20;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, currentRadius * 0.8, 0, Math.PI * 2);
      ctx.fill();

    } else if (this.type === 'vortex') {
      // Spiral Arms
      ctx.rotate(-this.spinAngle * 1.8);
      ctx.strokeStyle = 'rgba(142, 45, 226, 0.6)';
      ctx.lineWidth = 2.5;
      for (let arm = 0; arm < 3; arm++) {
        ctx.beginPath();
        const armAngle = (arm * Math.PI * 2) / 3;
        for (let r = 5; r < currentRadius * 2.2; r += 4) {
          const theta = armAngle + (r * 0.08);
          const px = Math.cos(theta) * r;
          const py = Math.sin(theta) * r;
          if (r === 5) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      ctx.shadowColor = '#8e2de2';
      ctx.shadowBlur = 18;
      ctx.fillStyle = '#2d0b5a';
      ctx.beginPath();
      ctx.arc(0, 0, currentRadius * 0.6, 0, Math.PI * 2);
      ctx.fill();

    } else if (this.type === 'repulsor') {
      // Forcefield Energy Hexagon / Rings
      ctx.strokeStyle = '#00f5a0';
      ctx.shadowColor = '#00f5a0';
      ctx.shadowBlur = 16;
      ctx.lineWidth = 2.0;

      for (let ring = 1; ring <= 3; ring++) {
        const ringRad = currentRadius * (0.5 + ring * 0.35);
        ctx.beginPath();
        ctx.arc(0, 0, ringRad, this.spinAngle * (ring % 2 === 0 ? 1 : -1), this.spinAngle + Math.PI * 1.5);
        ctx.stroke();
      }

      ctx.fillStyle = 'rgba(0, 245, 160, 0.2)';
      ctx.beginPath();
      ctx.arc(0, 0, currentRadius * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

// Shockwave Effect
class SupernovaShockwave {
  constructor(x, y, color = '#00f2fe', maxRadius = 380) {
    this.x = x;
    this.y = y;
    this.radius = 5;
    this.maxRadius = maxRadius;
    this.speed = 12;
    this.color = color;
    this.alpha = 1.0;
    this.active = true;
  }

  update(timeScale) {
    this.radius += this.speed * timeScale;
    this.alpha = Math.max(0, 1.0 - (this.radius / this.maxRadius));
    if (this.radius >= this.maxRadius || this.alpha <= 0.01) {
      this.active = false;
    }
  }

  draw(ctx) {
    if (!this.active) return;
    ctx.save();
    ctx.strokeStyle = this.color;
    ctx.lineWidth = Math.max(1, 4 * (1 - this.radius / this.maxRadius));
    ctx.globalAlpha = this.alpha;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 20;
    
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.stroke();
    
    ctx.restore();
  }
}

// Main Physics Engine Coordinator
class PhysicsEngine {
  constructor() {
    this.particles = [];
    this.poolSize = 8000;
    this.activeParticleCount = 3500;
    this.celestialBodies = [];
    this.shockwaves = [];
    
    // Physics Constants
    this.G = 1.2;
    this.friction = 0.992;
    this.turbulence = 0.35;
    this.timeScale = 1.0;
    this.bodyCollisions = true;
    this.currentThemeKey = 'nebula';
    
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    
    this.totalKineticEnergy = 0;
    
    this.initPool();
  }

  initPool() {
    this.particles = [];
    for (let i = 0; i < this.poolSize; i++) {
      this.particles.push(new Particle());
    }
  }

  setTheme(themeKey) {
    if (COLOR_THEMES[themeKey]) {
      this.currentThemeKey = themeKey;
      const theme = COLOR_THEMES[themeKey];
      // Recolor active particles smoothly
      let activeCount = 0;
      for (let p of this.particles) {
        if (p.active) {
          const dustColor = theme.dust[Math.floor(Math.random() * theme.dust.length)];
          p.r = dustColor.r;
          p.g = dustColor.g;
          p.b = dustColor.b;
          activeCount++;
        }
      }
    }
  }

  resize(w, h) {
    this.width = w;
    this.height = h;
  }

  // Add a celestial attractor
  addBody(x, y, type = 'blackhole') {
    const body = new CelestialBody(x, y, type);
    this.celestialBodies.push(body);
    
    // Trigger sound resonance on creation
    if (window.cosmicAudio) {
      window.cosmicAudio.playCelestialNote(0, { velocity: 0.8, duration: 2.2 });
    }
    return body;
  }

  // Clear all bodies and reset particles
  clearAll() {
    this.celestialBodies = [];
    this.shockwaves = [];
    for (let p of this.particles) {
      p.active = false;
    }
  }

  // Detonate Supernova at (x, y) or Center
  detonateSupernova(x = this.width / 2, y = this.height / 2) {
    const theme = COLOR_THEMES[this.currentThemeKey];
    this.shockwaves.push(new SupernovaShockwave(x, y, theme.primary, Math.max(this.width, this.height) * 0.75));

    // Spawn high-velocity radiant blast of particles
    const blastCount = 1200;
    let spawned = 0;

    for (let p of this.particles) {
      if (!p.active) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * 22;
        const dustColor = theme.dust[Math.floor(Math.random() * theme.dust.length)];
        p.spawn(
          x + Math.cos(angle) * (Math.random() * 8),
          y + Math.sin(angle) * (Math.random() * 8),
          Math.cos(angle) * speed,
          Math.sin(angle) * speed,
          dustColor,
          1.2 + Math.random() * 2.2,
          0.003 + Math.random() * 0.005 // Natural decay
        );
        spawned++;
        if (spawned >= blastCount) break;
      }
    }

    if (window.cosmicAudio) {
      window.cosmicAudio.playSupernovaBlast();
    }
  }

  // Generate a Spiral Galaxy
  spawnGalaxy(centerX = this.width / 2, centerY = this.height / 2, arms = 2, radius = 320, spin = 1) {
    const theme = COLOR_THEMES[this.currentThemeKey];
    
    // Central massive star/black hole
    const core = this.addBody(centerX, centerY, 'blackhole');
    core.mass = 4000;

    const count = 1800;
    let spawned = 0;

    for (let p of this.particles) {
      if (!p.active) {
        const armIndex = Math.floor(Math.random() * arms);
        const armOffset = (armIndex * 2 * Math.PI) / arms;
        
        // Logarithmic spiral r = a * e^(b * theta)
        const dist = 30 + Math.pow(Math.random(), 1.5) * (radius - 30);
        const theta = armOffset + dist * 0.015 + (Math.random() - 0.5) * 0.45;
        
        const px = centerX + Math.cos(theta) * dist;
        const py = centerY + Math.sin(theta) * dist;

        // Keplerian orbital velocity v = sqrt(G * M / r)
        const orbitalSpeed = Math.sqrt((this.G * Math.abs(core.mass)) / Math.max(dist, 40)) * spin;
        const tangentAngle = theta + (Math.PI / 2) * spin;
        
        const vx = Math.cos(tangentAngle) * orbitalSpeed + (Math.random() - 0.5) * 0.4;
        const vy = Math.sin(tangentAngle) * orbitalSpeed + (Math.random() - 0.5) * 0.4;

        const dustColor = theme.dust[Math.floor(Math.random() * theme.dust.length)];
        p.spawn(px, py, vx, vy, dustColor, 1.2 + Math.random() * 1.5, 0);

        spawned++;
        if (spawned >= count) break;
      }
    }
  }

  // Spawn Galaxy Collision
  spawnGalaxyCollision() {
    this.clearAll();
    const cx = this.width / 2;
    const cy = this.height / 2;

    // Galaxy 1 (Approaching from left)
    const g1 = this.addBody(cx - 260, cy - 80, 'blackhole');
    g1.vx = 0.65;
    g1.vy = 0.25;

    // Galaxy 2 (Approaching from right)
    const g2 = this.addBody(cx + 260, cy + 80, 'pulsar');
    g2.vx = -0.65;
    g2.vy = -0.25;

    const theme = COLOR_THEMES[this.currentThemeKey];
    let spawned = 0;
    const perGalaxy = 1600;

    // Spawn stars for G1
    for (let p of this.particles) {
      if (!p.active && spawned < perGalaxy) {
        const dist = 25 + Math.random() * 200;
        const theta = Math.random() * Math.PI * 2;
        const px = g1.x + Math.cos(theta) * dist;
        const py = g1.y + Math.sin(theta) * dist;
        const speed = Math.sqrt((this.G * g1.mass) / dist);
        const vx = g1.vx - Math.sin(theta) * speed;
        const vy = g1.vy + Math.cos(theta) * speed;

        p.spawn(px, py, vx, vy, theme.dust[0], 1.4, 0);
        spawned++;
      }
    }

    // Spawn stars for G2
    spawned = 0;
    for (let p of this.particles) {
      if (!p.active && spawned < perGalaxy) {
        const dist = 25 + Math.random() * 200;
        const theta = Math.random() * Math.PI * 2;
        const px = g2.x + Math.cos(theta) * dist;
        const py = g2.y + Math.sin(theta) * dist;
        const speed = Math.sqrt((this.G * g2.mass) / dist);
        const vx = g2.vx + Math.sin(theta) * speed;
        const vy = g2.vy - Math.cos(theta) * speed;

        p.spawn(px, py, vx, vy, theme.dust[1], 1.4, 0);
        spawned++;
      }
    }
  }

  // Draw Stream from Cosmic Brush
  emitBrushStream(x, y, dx, dy, count = 8) {
    const theme = COLOR_THEMES[this.currentThemeKey];
    let emitted = 0;
    for (let p of this.particles) {
      if (!p.active) {
        const spreadAngle = (Math.random() - 0.5) * 0.6;
        const speedMult = 0.8 + Math.random() * 0.8;
        const vx = (dx * speedMult) + Math.cos(spreadAngle) * 0.8;
        const vy = (dy * speedMult) + Math.sin(spreadAngle) * 0.8;
        const color = theme.dust[Math.floor(Math.random() * theme.dust.length)];

        p.spawn(
          x + (Math.random() - 0.5) * 12,
          y + (Math.random() - 0.5) * 12,
          vx,
          vy,
          color,
          1.2 + Math.random() * 1.8,
          0
        );
        emitted++;
        if (emitted >= count) break;
      }
    }
  }

  // Main Step Physics Simulation Loop
  update() {
    const bounds = { width: this.width, height: this.height };
    const micEnergy = window.cosmicAudio ? window.cosmicAudio.getMicEnergy() : 0;
    const effectiveTurbulence = this.turbulence + micEnergy * 1.8;

    // Update Celestial Bodies
    for (let body of this.celestialBodies) {
      body.update(this.timeScale, bounds);
    }

    // Update Shockwaves
    for (let sw of this.shockwaves) {
      sw.update(this.timeScale);
    }
    this.shockwaves = this.shockwaves.filter(sw => sw.active);

    // Mutual gravitational attraction between celestial bodies
    if (this.bodyCollisions && this.celestialBodies.length > 1) {
      const bLen = this.celestialBodies.length;
      for (let i = 0; i < bLen; i++) {
        for (let j = i + 1; j < bLen; j++) {
          const b1 = this.celestialBodies[i];
          const b2 = this.celestialBodies[j];
          const dx = b2.x - b1.x;
          const dy = b2.y - b1.y;
          const distSq = dx * dx + dy * dy + 400; // Softening
          const dist = Math.sqrt(distSq);
          
          const force = (this.G * 0.08 * (b1.mass * b2.mass)) / distSq;
          const fx = (dx / dist) * force;
          const fy = (dy / dist) * force;

          b1.vx += (fx / b1.mass) * this.timeScale;
          b1.vy += (fy / b1.mass) * this.timeScale;
          b2.vx -= (fx / b2.mass) * this.timeScale;
          b2.vy -= (fy / b2.mass) * this.timeScale;

          // Sound trigger when celestial bodies close in
          if (dist < b1.radius + b2.radius + 30 && window.cosmicAudio) {
            window.cosmicAudio.triggerResonance(0.8, (b1.x / this.width) * 2 - 1);
          }
        }
      }
    }

    // Update Particles
    let kineticSum = 0;
    const bodyCount = this.celestialBodies.length;
    const epsSq = 250; // Softening parameter to prevent infinity singularity

    for (let p of this.particles) {
      if (!p.active) continue;

      // Apply gravity from all celestial bodies
      for (let i = 0; i < bodyCount; i++) {
        const body = this.celestialBodies[i];
        const dx = body.x - p.x;
        const dy = body.y - p.y;
        const distSq = dx * dx + dy * dy + epsSq;
        const dist = Math.sqrt(distSq);

        if (body.type === 'vortex') {
          // Tangential vortex suction
          const tangentX = -dy / dist;
          const tangentY = dx / dist;
          const pull = (this.G * body.mass) / distSq;
          
          p.ax += (dx / dist) * pull * 0.5 + tangentX * pull * 1.5;
          p.ay += (dy / dist) * pull * 0.5 + tangentY * pull * 1.5;

        } else if (body.type === 'pulsar') {
          // Pulsar rhythmic shock force
          const pull = (this.G * body.mass) / distSq;
          const pulseKick = Math.sin(body.pulsePhase * 3.0) > 0.8 ? 2.5 : 1.0;
          p.ax += (dx / dist) * pull * pulseKick;
          p.ay += (dy / dist) * pull * pulseKick;

        } else {
          // Standard Newton gravitational attraction / Repulsion
          const force = (this.G * body.mass) / distSq;
          p.ax += (dx / dist) * force;
          p.ay += (dy / dist) * force;
        }

        // Particle event horizon consumption / bounce
        if (dist < body.radius * 0.85) {
          if (body.type === 'blackhole') {
            // Relativistic slingshot or recycle
            p.x = body.x + (Math.random() - 0.5) * 4;
            p.y = body.y + (Math.random() - 0.5) * 4;
            const jetAngle = body.spinAngle + (Math.random() > 0.5 ? Math.PI / 2 : -Math.PI / 2);
            p.vx = Math.cos(jetAngle) * (8 + Math.random() * 12);
            p.vy = Math.sin(jetAngle) * (8 + Math.random() * 12);
            if (window.cosmicAudio) {
              window.cosmicAudio.triggerResonance(0.3, (p.x / this.width) * 2 - 1);
            }
          }
        }
      }

      // Shockwave forces
      for (let sw of this.shockwaves) {
        const dx = p.x - sw.x;
        const dy = p.y - sw.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (Math.abs(dist - sw.radius) < 25) {
          const push = (1 - dist / sw.maxRadius) * 16;
          p.vx += (dx / dist) * push;
          p.vy += (dy / dist) * push;
        }
      }

      // Step particle
      p.update(this.friction, this.timeScale, effectiveTurbulence);

      // Kinetic energy tally
      kineticSum += (p.vx * p.vx + p.vy * p.vy);

      // Screen boundary wrap / soft rebound
      if (p.x < -60) p.x = this.width + 50;
      if (p.x > this.width + 60) p.x = -50;
      if (p.y < -60) p.y = this.height + 50;
      if (p.y > this.height + 60) p.y = -50;
    }

    this.totalKineticEnergy = kineticSum;
  }
}

// Global Physics Engine Instance
window.cosmicPhysics = new PhysicsEngine();
