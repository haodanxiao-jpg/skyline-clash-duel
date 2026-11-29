// All of the game's sounds are synthesised with WebAudio — short noise
// bursts for impacts, pitched blips for swings and bells — so the game
// ships no audio files. The context is created lazily on the first user
// gesture, and every call is safe when audio is unavailable.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      this.ctx = new AudioCtor();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  tone(freqFrom, freqTo, seconds, type = 'square', volume = 0.4) {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), t + seconds);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + seconds);
  }

  noise(seconds, volume = 0.5, lowpass = 2400) {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    source.connect(filter).connect(gain).connect(this.master);
    source.start(t);
  }

  swing(heavy) {
    this.noise(heavy ? 0.16 : 0.09, 0.25, heavy ? 1200 : 2600);
    if (heavy) this.tone(300, 90, 0.16, 'sawtooth', 0.18);
  }

  hit(heavy) {
    this.noise(heavy ? 0.2 : 0.11, 0.6, heavy ? 900 : 1800);
    this.tone(heavy ? 160 : 220, 50, heavy ? 0.22 : 0.12, 'triangle', 0.5);
  }

  block() {
    this.tone(880, 620, 0.07, 'square', 0.22);
    this.noise(0.05, 0.18, 3200);
  }

  ko() {
    this.noise(0.45, 0.7, 700);
    this.tone(220, 34, 0.5, 'sawtooth', 0.5);
  }

  bell() {
    this.tone(1244, 1240, 0.35, 'sine', 0.4);
    this.tone(1866, 1860, 0.22, 'sine', 0.18);
  }

  select() {
    this.tone(660, 990, 0.08, 'square', 0.25);
  }

  jump() {
    this.tone(280, 560, 0.1, 'sine', 0.15);
  }
}
