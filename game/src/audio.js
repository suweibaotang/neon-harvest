// Neon Harvest — every sound is synthesized with WebAudio: no audio files,
// no network, just oscillators and filtered noise. The context is created
// lazily on the first user gesture so browsers allow it.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = 0;
    this.musicStep = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  blip(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol || 0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, vol, lowFreq) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq || 1200;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
  }

  // Catch: pitch climbs with the combo so a hot streak sounds hot.
  catch(combo) {
    const base = 520 + Math.min(combo, 24) * 18;
    this.blip(base, 0.12, 'sine', 0.22, base * 1.6);
    this.blip(base * 2, 0.08, 'triangle', 0.08, base * 2.4);
  }

  gold() {
    [660, 830, 990, 1320].forEach((f, i) => {
      setTimeout(() => this.blip(f, 0.16, 'triangle', 0.2), i * 55);
    });
  }

  heart() {
    this.blip(420, 0.2, 'sine', 0.22, 840);
    this.blip(840, 0.24, 'sine', 0.16, 1260);
  }

  shatter() {
    this.noise(0.18, 0.28, 2600);
    this.blip(180, 0.16, 'square', 0.14, 60);
  }

  hurt() {
    this.noise(0.35, 0.4, 700);
    this.blip(160, 0.4, 'sawtooth', 0.22, 55);
  }

  dash() {
    this.noise(0.14, 0.16, 3400);
    this.blip(300, 0.14, 'sine', 0.1, 720);
  }

  nearMiss() {
    this.blip(980, 0.07, 'triangle', 0.12, 1240);
  }

  waveClear() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.blip(f, 0.22, 'triangle', 0.2), i * 90);
    });
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => {
      setTimeout(() => this.blip(f, 0.34, 'sawtooth', 0.14), i * 170);
    });
  }

  start() {
    [262, 392, 523].forEach((f, i) => {
      setTimeout(() => this.blip(f, 0.14, 'triangle', 0.18), i * 70);
    });
  }

  // A quiet pentatonic pluck loop, one note per beat, only while playing.
  musicTick(dt, playing) {
    if (!this.ctx || this.muted || !playing) return;
    this.musicTimer += dt;
    if (this.musicTimer < 0.42) return;
    this.musicTimer = 0;
    const scale = [220, 262, 294, 330, 392, 440, 523];
    const note = scale[this.musicStep % scale.length];
    this.musicStep += this.musicStep % 3 === 0 ? 2 : 1;
    this.blip(note, 0.5, 'sine', 0.045);
  }
}
