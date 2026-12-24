// Procedural WebAudio: wind, birdsong, footsteps, scooter hum, quest chimes
// and the sky bell. Nothing loads; every sound is synthesised on first input.
export class ValeAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.engineOsc = null;
    this.engineGain = null;
    this.birdTimer = 2;
  }

  ensureStarted() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    this.master.connect(this.ctx.destination);
    this.startWind();
    this.startEngine();
  }

  startWind() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
      data[i] = last * 3.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = ctx.createGain();
    gain.gain.value = 0.16;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.07;
    lfo.connect(lfoGain).connect(gain.gain);
    src.connect(filter).connect(gain).connect(this.master);
    src.start();
    lfo.start();
  }

  startEngine() {
    const ctx = this.ctx;
    this.engineOsc = ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 55;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    this.engineGain = ctx.createGain();
    this.engineGain.gain.value = 0;
    this.engineOsc.connect(filter).connect(this.engineGain).connect(this.master);
    this.engineOsc.start();
  }

  setEngine(speedRatio, riding) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.engineGain.gain.setTargetAtTime(riding ? 0.05 + speedRatio * 0.07 : 0, t, 0.12);
    this.engineOsc.frequency.setTargetAtTime(52 + speedRatio * 96, t, 0.12);
  }

  tone(freq, dur, type = 'sine', vol = 0.2, delay = 0, slideTo = null) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  footstep(running) {
    this.tone(running ? 130 : 105, 0.09, 'triangle', 0.07, 0, 62);
  }

  chime() {
    [880, 1174.7, 1568].forEach((f, i) => this.tone(f, 0.55, 'sine', 0.16, i * 0.09));
  }

  shardSparkle() {
    this.tone(1568, 0.3, 'sine', 0.14);
    this.tone(2093, 0.42, 'sine', 0.12, 0.07);
  }

  discovery() {
    [523.3, 659.3, 784, 1046.5].forEach((f, i) => this.tone(f, 0.7, 'triangle', 0.15, i * 0.11));
  }

  skyBell() {
    [392, 587.3, 784, 1174.7].forEach((f, i) => this.tone(f, 2.6 - i * 0.4, 'sine', 0.2 - i * 0.035, i * 0.02));
    [523.3, 659.3, 784].forEach((f, i) => this.tone(f, 1.1, 'triangle', 0.1, 0.5 + i * 0.16));
  }

  talkBlip() {
    this.tone(660 + Math.random() * 180, 0.09, 'square', 0.045);
  }

  birdChirp() {
    const base = 2400 + Math.random() * 900;
    this.tone(base, 0.11, 'sine', 0.05, 0, base * 1.35);
    this.tone(base * 1.18, 0.13, 'sine', 0.045, 0.15, base * 0.92);
  }

  updateAmbient(dt, isDay) {
    if (!this.ctx) return;
    this.birdTimer -= dt;
    if (this.birdTimer <= 0) {
      this.birdTimer = 2.5 + Math.random() * 5;
      if (isDay) this.birdChirp();
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }
}
