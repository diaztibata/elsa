/**
 * AETHERIA — Generative Cosmic Audio Engine
 * Web Audio API procedural synthesizer, binaural drone generator,
 * algorithmic arpeggiator, spatial reverb & celestial chord harmonizer.
 */

class CosmicAudioEngine {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.reverbNode = null;
    this.delayNode = null;
    this.delayFeedback = null;
    this.analyser = null;
    this.dataArray = null;
    
    // Synth state
    this.isMuted = false;
    this.volume = 0.75;
    this.isInitialized = false;
    this.binauralDroneActive = true;
    this.physicsSoundEnabled = true;
    this.currentScaleKey = 'lydianCosmic';
    
    // Ambient Drone Oscillators
    this.droneVoices = [];
    this.droneGain = null;
    
    // Mic reactivity
    this.micStream = null;
    this.micAnalyser = null;
    this.micDataArray = null;
    this.isMicActive = false;

    // Scales definition (MIDI note numbers mapped to frequencies)
    this.scales = {
      lydianCosmic: {
        name: "Lydian Cósmico",
        notes: [54, 58, 61, 65, 66, 70, 73, 77, 78, 82], // F# Lydian (F#, A#, C#, E#, F#, G#, A#...)
        root: "F# Maj9"
      },
      pentatonicMajor: {
        name: "Pentatónica Astral",
        notes: [48, 52, 55, 57, 60, 64, 67, 69, 72, 76], // C Major Pentatonic
        root: "C Maj (Astral)"
      },
      dorianNebula: {
        name: "Dorian Nebulosa",
        notes: [50, 53, 55, 57, 60, 62, 65, 67, 69, 72], // D Dorian
        root: "D min7 (Dorian)"
      },
      zenInsen: {
        name: "Zen Insen Japonés",
        notes: [45, 46, 50, 52, 55, 57, 58, 62, 64, 67], // A Insen
        root: "A Zen Insen"
      },
      deepSpaceDrone: {
        name: "Drones de Vacío",
        notes: [36, 43, 48, 55, 60, 67, 72], // C Low Fifths & Octaves
        root: "C0 Sub-Bass"
      },
      chromaticChaos: {
        name: "Caos Cromático",
        notes: [48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61, 62, 63, 64],
        root: "Quantum Chromatic"
      }
    };

    // Arpeggiator Timer
    this.arpBpm = 120;
    this.arpInterval = null;
    this.arpStep = 0;

    // Rate-limiting for particle collisions
    this.lastTriggerTime = 0;
    this.activeVoiceCount = 0;
    this.maxVoices = 16;
  }

  // Convert MIDI note number to frequency (Hz)
  midiToFreq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  // Initialize Web Audio Context on first interaction
  async init() {
    if (this.isInitialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      return;
    }

    const AudioContext = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AudioContext();

    // Master Gain
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);

    // Analyser Node for HUD visualizer
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 64;
    this.analyser.smoothingTimeConstant = 0.85;
    this.dataArray = new Uint8Array(this.analyser.frequencyBinCount);

    // Delay & Spatial Feedback Loop
    this.delayNode = this.ctx.createDelay();
    this.delayNode.delayTime.setValueAtTime(0.375, this.ctx.currentTime); // Dotted 8th note feel

    this.delayFeedback = this.ctx.createGain();
    this.delayFeedback.gain.setValueAtTime(0.42, this.ctx.currentTime);

    const delayFilter = this.ctx.createBiquadFilter();
    delayFilter.type = "lowpass";
    delayFilter.frequency.setValueAtTime(3200, this.ctx.currentTime);

    this.delayNode.connect(this.delayFeedback);
    this.delayFeedback.connect(delayFilter);
    delayFilter.connect(this.delayNode);

    // Reverb Impulse Generator (Synthesized Ethereal Space Hall)
    this.reverbNode = this.ctx.createConvolver();
    this.reverbNode.buffer = this.generateSpaceImpulse(3.5, 2.0);

    const reverbGain = this.ctx.createGain();
    reverbGain.gain.setValueAtTime(0.75, this.ctx.currentTime);

    // Connect chain
    this.reverbNode.connect(reverbGain);
    reverbGain.connect(this.masterGain);

    this.delayNode.connect(reverbGain);
    this.delayNode.connect(this.masterGain);

    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);

    // Start background drone & arpeggiator
    this.initBinauralDrone();
    this.startArpeggiator();

    this.isInitialized = true;
  }

  // Procedural Impulse Response for Space Reverb
  generateSpaceImpulse(duration, decay) {
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * duration;
    const impulse = this.ctx.createBuffer(2, length, sampleRate);
    const left = impulse.getChannelData(0);
    const right = impulse.getChannelData(1);

    for (let i = 0; i < length; i++) {
      const n = i;
      const t = n / sampleRate;
      // Exponential decay with noise diffusion & gentle sine modulation
      const envelope = Math.exp(-t * decay) * (1 + 0.15 * Math.sin(t * 12.0));
      left[i] = (Math.random() * 2 - 1) * envelope;
      right[i] = (Math.random() * 2 - 1) * envelope;
    }
    return impulse;
  }

  // Initialize Deep Binaural Space Drone
  initBinauralDrone() {
    this.droneGain = this.ctx.createGain();
    this.droneGain.gain.setValueAtTime(0.18, this.ctx.currentTime);

    const droneFilter = this.ctx.createBiquadFilter();
    droneFilter.type = "lowpass";
    droneFilter.frequency.setValueAtTime(260, this.ctx.currentTime);

    // Drone frequencies (Sub-bass + warm fifth + harmonic shimmer)
    const baseFreq = 55.0; // A1
    const freqs = [baseFreq, baseFreq * 1.4983, baseFreq * 2.0, baseFreq * 3.01];

    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
      
      osc.type = idx === 0 ? "sine" : "triangle";
      // Slight binaural detuning for organic beating
      const detuneOffset = (idx % 2 === 0 ? 0.35 : -0.35) * (idx + 1);
      osc.frequency.setValueAtTime(f + detuneOffset, this.ctx.currentTime);

      const oscGain = this.ctx.createGain();
      oscGain.gain.setValueAtTime(0.25 / (idx + 1), this.ctx.currentTime);

      if (panner) {
        panner.pan.setValueAtTime(idx % 2 === 0 ? -0.4 : 0.4, this.ctx.currentTime);
        osc.connect(oscGain);
        oscGain.connect(panner);
        panner.connect(droneFilter);
      } else {
        osc.connect(oscGain);
        oscGain.connect(droneFilter);
      }

      osc.start();
      this.droneVoices.push(osc);
    });

    droneFilter.connect(this.droneGain);
    this.droneGain.connect(this.reverbNode);
    this.droneGain.connect(this.masterGain);
  }

  // Play Celestial Note with ADSR Envelope & Stereo Panning
  playCelestialNote(noteIndex = null, options = {}) {
    if (!this.isInitialized || this.isMuted) return;
    if (this.activeVoiceCount >= this.maxVoices) return;

    const scale = this.scales[this.currentScaleKey];
    let midi;
    if (noteIndex !== null && noteIndex !== undefined) {
      midi = scale.notes[Math.abs(noteIndex) % scale.notes.length];
    } else {
      const randIdx = Math.floor(Math.random() * scale.notes.length);
      midi = scale.notes[randIdx];
    }

    const freq = this.midiToFreq(midi);
    const now = this.ctx.currentTime;
    const duration = options.duration || 1.8;
    const velocity = options.velocity !== undefined ? Math.min(Math.max(options.velocity, 0.1), 1.0) : 0.6;
    const pan = options.pan !== undefined ? Math.min(Math.max(options.pan, -1.0), 1.0) : 0.0;
    const type = options.type || (Math.random() > 0.4 ? "sine" : "triangle");

    this.activeVoiceCount++;

    // Main Oscillator
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    // Harmonic Sub / Shimmer Oscillator
    const subOsc = this.ctx.createOscillator();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(freq * 0.5, now);

    // Filter
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(freq * 3.5, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(freq * 0.8, 120), now + duration);

    // Envelope Gain (ADSR)
    const envGain = this.ctx.createGain();
    envGain.gain.setValueAtTime(0.0001, now);
    // Attack
    envGain.gain.linearRampToValueAtTime(0.28 * velocity, now + 0.04);
    // Decay / Release
    envGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    // Panner
    let outNode = envGain;
    if (this.ctx.createStereoPanner) {
      const panner = this.ctx.createStereoPanner();
      panner.pan.setValueAtTime(pan, now);
      envGain.connect(panner);
      outNode = panner;
    }

    // Wiring
    osc.connect(filter);
    subOsc.connect(filter);
    filter.connect(envGain);

    // Send to Master, Delay and Space Reverb
    outNode.connect(this.masterGain);
    outNode.connect(this.delayNode);
    outNode.connect(this.reverbNode);

    osc.start(now);
    subOsc.start(now);
    osc.stop(now + duration + 0.1);
    subOsc.stop(now + duration + 0.1);

    setTimeout(() => {
      this.activeVoiceCount = Math.max(0, this.activeVoiceCount - 1);
    }, (duration + 0.1) * 1000);
  }

  // Trigger sound when celestial bodies or particles collide / orbit
  triggerResonance(intensity = 0.5, pan = 0) {
    if (!this.physicsSoundEnabled) return;
    const now = performance.now();
    if (now - this.lastTriggerTime < 80) return; // Throttle
    this.lastTriggerTime = now;

    const scale = this.scales[this.currentScaleKey];
    const randNoteIdx = Math.floor(Math.random() * scale.notes.length);
    this.playCelestialNote(randNoteIdx, {
      velocity: intensity,
      pan: pan,
      duration: 1.2 + intensity * 1.5
    });
  }

  // Supernova Detonation Chord Explosion
  playSupernovaBlast() {
    if (!this.isInitialized || this.isMuted) return;

    const now = this.ctx.currentTime;
    const scale = this.scales[this.currentScaleKey];

    // Trigger powerful full arpeggiated chord
    scale.notes.forEach((midi, idx) => {
      setTimeout(() => {
        this.playCelestialNote(idx, {
          velocity: 0.85,
          duration: 3.5,
          type: idx % 2 === 0 ? "sawtooth" : "triangle",
          pan: (idx / scale.notes.length) * 1.8 - 0.9
        });
      }, idx * 60);
    });

    // Deep Sub-Bass Impact Boom
    const subOsc = this.ctx.createOscillator();
    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(140, now);
    subOsc.frequency.exponentialRampToValueAtTime(32, now + 1.8);

    const subGain = this.ctx.createGain();
    subGain.gain.setValueAtTime(0.7, now);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

    subOsc.connect(subGain);
    subGain.connect(this.masterGain);
    subGain.connect(this.reverbNode);

    subOsc.start(now);
    subOsc.stop(now + 2.3);
  }

  // Algorithmic Ambient Arpeggiator
  startArpeggiator() {
    if (this.arpInterval) clearInterval(this.arpInterval);

    const stepTime = (60 / this.arpBpm) * 500; // 8th note interval in ms
    this.arpInterval = setInterval(() => {
      if (!this.isInitialized || this.isMuted) return;
      
      const scale = this.scales[this.currentScaleKey];
      // Melodic procedural pattern
      const pattern = [0, 2, 4, 1, 3, 5, 2, 6];
      const noteIdx = pattern[this.arpStep % pattern.length];
      
      // Ethereal subtle pluck
      this.playCelestialNote(noteIdx, {
        velocity: 0.35 + (this.arpStep % 4 === 0 ? 0.2 : 0),
        duration: 1.4,
        type: "sine",
        pan: Math.sin(this.arpStep * 0.5) * 0.6
      });

      this.arpStep++;
    }, stepTime);
  }

  setBpm(bpm) {
    this.arpBpm = bpm;
    this.startArpeggiator();
  }

  setScale(scaleKey) {
    if (this.scales[scaleKey]) {
      this.currentScaleKey = scaleKey;
      return this.scales[scaleKey];
    }
  }

  setVolume(val) {
    this.volume = val;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime, 0.05);
    }
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime, 0.05);
    }
    return this.isMuted;
  }

  setReverbLevel(level) {
    // level: 0.0 to 1.0
    if (this.reverbNode && this.ctx) {
      // Adjust feedback
      if (this.delayFeedback) {
        this.delayFeedback.gain.setTargetAtTime(0.2 + level * 0.5, this.ctx.currentTime, 0.05);
      }
    }
  }

  toggleBinauralDrone(active) {
    this.binauralDroneActive = active;
    if (this.droneGain && this.ctx) {
      this.droneGain.gain.setTargetAtTime(active ? 0.18 : 0, this.ctx.currentTime, 0.1);
    }
  }

  // Get Frequency Spectrum for HUD Canvas
  getSpectrumData() {
    if (!this.analyser || !this.dataArray) return null;
    this.analyser.getByteFrequencyData(this.dataArray);
    return this.dataArray;
  }

  // Microphone Audio Reactive Stream
  async toggleMicReactivity() {
    if (this.isMicActive) {
      if (this.micStream) {
        this.micStream.getTracks().forEach(track => track.stop());
        this.micStream = null;
      }
      this.isMicActive = false;
      return false;
    }

    try {
      if (!this.ctx) await this.init();
      this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      const micSource = this.ctx.createMediaStreamSource(this.micStream);
      
      this.micAnalyser = this.ctx.createAnalyser();
      this.micAnalyser.fftSize = 64;
      this.micDataArray = new Uint8Array(this.micAnalyser.frequencyBinCount);
      
      micSource.connect(this.micAnalyser);
      this.isMicActive = true;
      return true;
    } catch (err) {
      console.warn("No se pudo acceder al micrófono:", err);
      this.isMicActive = false;
      return false;
    }
  }

  getMicEnergy() {
    if (!this.isMicActive || !this.micAnalyser || !this.micDataArray) return 0;
    this.micAnalyser.getByteFrequencyData(this.micDataArray);
    let sum = 0;
    for (let i = 0; i < this.micDataArray.length; i++) {
      sum += this.micDataArray[i];
    }
    return sum / (this.micDataArray.length * 255);
  }
}

// Global Audio Engine Instance
window.cosmicAudio = new CosmicAudioEngine();
