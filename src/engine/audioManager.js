/**
 * AudioManager — Tích hợp 5 file WAV thật người dùng tải về + Web Audio API cho tiếng đấm/Atomic/BGM
 * Hỗ trợ: Music Volume, SFX Volume, Mute All, chống chồng âm thanh spam, không tự phát trước tương tác.
 */
const WAV_MAP = {
  click: 'assets/audio/ui/button_click.wav',
  levelUp: 'assets/audio/rewards/level_up.wav',
  powerUp: 'assets/audio/combat/power_up.wav',
  levelComplete: 'assets/audio/rewards/level_completed.wav',
  coinWin: 'assets/audio/rewards/coin_win.wav',
};

export class AudioManager {
  constructor(settings) {
    this.ctx = null;
    this.musicVolume = settings.musicVolume ?? 0.5;
    this.sfxVolume = settings.sfxVolume ?? 0.75;
    this.muted = Boolean(settings.muteAll);
    this.bgmTimer = null;
    this.bgmPlaying = false;
    this.bgmStep = 0;

    this.wavBuffers = {};
    this.lastPlayedAt = {};
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        this._preloadWavs();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  async _preloadWavs() {
    if (!this.ctx) return;
    for (const [key, url] of Object.entries(WAV_MAP)) {
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const arr = await res.arrayBuffer();
        this.wavBuffers[key] = await this.ctx.decodeAudioData(arr);
      } catch {
        // Fallback smoothly to procedural synth
      }
    }
  }

  setVolumes(musicVol, sfxVol) {
    this.musicVolume = musicVol;
    this.sfxVolume = sfxVol;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  _playWav(key, volumeMult = 0.8, minIntervalMs = 60) {
    if (this.muted || this.sfxVolume <= 0.001 || !this.ctx) return false;
    const buf = this.wavBuffers[key];
    if (!buf) return false;

    const nowMs = performance.now();
    if (nowMs - (this.lastPlayedAt[key] || 0) < minIntervalMs) return true;
    this.lastPlayedAt[key] = nowMs;

    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const gain = this.ctx.createGain();
    gain.gain.value = Math.min(1, this.sfxVolume * volumeMult);
    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(0);
    return true;
  }

  _tone(freqStart, freqEnd, duration, type = 'sine', vol = 0.25, delay = 0) {
    if (this.muted || !this.ctx || this.sfxVolume <= 0.001) return;
    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    gain.gain.setValueAtTime(vol * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  _noise(duration, vol = 0.2, filterFreq = 900, delay = 0) {
    if (this.muted || !this.ctx || this.sfxVolume <= 0.001) return;
    const now = this.ctx.currentTime + delay;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  playPunchMiss() {
    this.unlock();
    this._noise(0.09, 0.14, 1400);
    this._tone(260, 90, 0.08, 'triangle', 0.12);
  }

  playPunchHit() {
    this.unlock();
    this._tone(190, 48, 0.12, 'sawtooth', 0.28);
    this._noise(0.11, 0.3, 1800);
    this._tone(520, 180, 0.07, 'square', 0.14);
  }

  playPlayerHurt() {
    this.unlock();
    this._tone(210, 65, 0.28, 'sawtooth', 0.34);
    this._noise(0.22, 0.28, 700);
  }

  playAtomic() {
    this.unlock();
    this._playWav('powerUp', 0.55, 100);
    this._tone(110, 620, 0.38, 'sine', 0.26, 0);
    this._tone(140, 28, 1.05, 'sawtooth', 0.4, 0.35);
    this._noise(0.95, 0.42, 1200, 0.35);
  }

  playKaioken() {
    this.unlock();
    if (!this._playWav('powerUp', 0.72, 120)) {
      this._tone(180, 740, 0.42, 'sawtooth', 0.24);
    }
  }

  playTransform() {
    this.unlock();
    this._playWav('powerUp', 0.85, 120);
    this._tone(140, 960, 0.55, 'sawtooth', 0.2, 0.05);
  }

  playBossWarning() {
    this.unlock();
    this._tone(580, 440, 0.14, 'square', 0.2, 0);
    this._tone(580, 440, 0.14, 'square', 0.2, 0.18);
  }

  playCounter() {
    this.unlock();
    this._tone(420, 1180, 0.16, 'triangle', 0.3);
    this._noise(0.14, 0.32, 2400);
  }

  playLevelComplete() {
    this.unlock();
    if (!this._playWav('levelComplete', 0.82, 200)) {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => this._tone(n, n * 1.01, 0.24, 'triangle', 0.22, i * 0.1));
    }
  }

  playPowerUp() {
    this.unlock();
    if (!this._playWav('levelUp', 0.85, 120)) {
      this._tone(160, 720, 0.45, 'sawtooth', 0.24, 0);
    }
  }

  playCoinWin() {
    this.unlock();
    if (!this._playWav('coinWin', 0.72, 90)) {
      this._tone(880, 1320, 0.12, 'triangle', 0.18);
    }
  }

  playClick() {
    this.unlock();
    if (!this._playWav('click', 0.48, 50)) {
      this._tone(640, 880, 0.06, 'sine', 0.14);
    }
  }

  startBGM(isBoss = false) {
    this.stopBGM();
    this.bgmPlaying = true;
    this.bgmStep = 0;
    const bassLine = isBoss
      ? [110, 110, 130.8, 123.5, 110, 110, 146.8, 130.8]
      : [130.8, 130.8, 155.6, 174.6, 130.8, 130.8, 196.0, 174.6];
    const tempoMs = isBoss ? 190 : 230;

    this.bgmTimer = setInterval(() => {
      if (this.muted || !this.bgmPlaying || !this.ctx || this.musicVolume <= 0.01) return;
      const now = this.ctx.currentTime;
      const freq = bassLine[this.bgmStep % bassLine.length];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isBoss ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.055 * this.musicVolume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.19);
      this.bgmStep++;
    }, tempoMs);
  }

  stopBGM() {
    this.bgmPlaying = false;
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}
