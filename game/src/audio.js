// Gobble Run — sound: every sound is synthesized with WebAudio, no audio
// files. Footsteps and gobbles, the alert sting, the knife whoosh, the
// caught thud and the escape fanfare. The context only starts on a gesture.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this._stepAlt = false;
  }

  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0.35;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch { /* sound is garnish: a failed context never stops the game */ }
  }

  get ready() { return !!this.ctx && this.ctx.state === 'running' && !this.muted; }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ready) return;
    try {
      const t0 = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g); g.connect(this.master);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch { /* ignore */ }
  }

  _noise(dur, vol, filterFreq) {
    if (!this.ready) return;
    try {
      const t0 = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass'; f.frequency.value = filterFreq; f.Q.value = 0.8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t0);
    } catch { /* ignore */ }
  }

  step() { // turkey footstep: soft alternating thud
    this._stepAlt = !this._stepAlt;
    this._tone(this._stepAlt ? 170 : 150, 0.07, 'sine', 0.10, 90);
  }

  gobble() { // the turkey's own two-note gobble on collecting corn
    this._tone(620, 0.09, 'square', 0.08, 480);
    setTimeout(() => this._tone(540, 0.12, 'square', 0.08, 380), 90);
  }

  alert() { // farmer spots you: sharp rising sting
    this._tone(220, 0.16, 'sawtooth', 0.14, 660);
    this._tone(330, 0.14, 'sawtooth', 0.10, 880);
  }

  whoosh() { this._noise(0.28, 0.16, 1400); } // knife in flight
  dash() { this._noise(0.18, 0.12, 900); }

  caught() { // heavy thud + low fall
    this._tone(140, 0.35, 'sine', 0.28, 45);
    this._noise(0.25, 0.20, 300);
  }

  stageClear() { // little rising arpeggio on reaching a stage exit
    [523, 659, 784].forEach((f, i) => setTimeout(() => this._tone(f, 0.18, 'triangle', 0.14), i * 90));
  }

  escape() { // Thanksgiving fanfare: the turkey got away
    [523, 659, 784, 1047, 784, 1047].forEach((f, i) => setTimeout(() => this._tone(f, 0.28, 'triangle', 0.16), i * 130));
  }
}
