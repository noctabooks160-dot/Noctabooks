export type AmbientMode = 'off' | 'lluvia' | 'chimenea' | 'biblioteca' | 'piano';

class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private cleanupNodes: Array<() => void> = [];
  private activeMode: AmbientMode = 'off';
  private volume = 0.35;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08);
    }
  }

  public stop() {
    for (const clean of this.cleanupNodes) {
      try {
        clean();
      } catch {
        // ignore cleanup error
      }
    }
    this.cleanupNodes = [];
    this.masterGain = null;
    this.activeMode = 'off';
  }

  private createNoiseBuffer(ctx: AudioContext, seconds: number, color: 'pink' | 'brown'): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const output = buffer.getChannelData(0);
    if (color === 'brown') {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = output[i];
        output[i] *= 3.2;
      }
    } else {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  public start(mode: AmbientMode, volume?: number) {
    if (typeof volume === 'number') {
      this.volume = Math.max(0, Math.min(1, volume));
    }
    if (mode === this.activeMode && mode !== 'off') return;
    this.stop();
    if (mode === 'off') return;

    const ctx = this.ensureContext();
    if (!ctx) return;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(this.volume, ctx.currentTime + 0.6);
    master.connect(ctx.destination);
    this.masterGain = master;
    this.activeMode = mode;

    if (mode === 'lluvia') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 4, 'pink');
      src.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'lowpass';
      bandpass.frequency.value = 1350;

      const highpass = ctx.createBiquadFilter();
      highpass.type = 'highpass';
      highpass.frequency.value = 220;

      const gain = ctx.createGain();
      gain.gain.value = 0.45;

      src.connect(highpass);
      highpass.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(master);
      src.start();

      this.cleanupNodes.push(() => {
        src.stop();
        src.disconnect();
        master.disconnect();
      });
    } else if (mode === 'chimenea') {
      const rumbleSrc = ctx.createBufferSource();
      rumbleSrc.buffer = this.createNoiseBuffer(ctx, 5, 'brown');
      rumbleSrc.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 280;

      const rumbleGain = ctx.createGain();
      rumbleGain.gain.value = 0.55;

      rumbleSrc.connect(lowpass);
      lowpass.connect(rumbleGain);
      rumbleGain.connect(master);
      rumbleSrc.start();

      // Subtle random embers crackle
      const crackleTimer = window.setInterval(() => {
        if (!this.ctx || !this.masterGain || this.activeMode !== 'chimenea') return;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1800 + Math.random() * 2400;
        osc.type = 'triangle';
        osc.frequency.value = 120 + Math.random() * 340;
        const now = this.ctx.currentTime;
        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(0.06 + Math.random() * 0.08, now + 0.004);
        env.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);
        osc.connect(filter);
        filter.connect(env);
        env.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.05);
      }, 420);

      this.cleanupNodes.push(() => {
        window.clearInterval(crackleTimer);
        rumbleSrc.stop();
        rumbleSrc.disconnect();
        master.disconnect();
      });
    } else if (mode === 'biblioteca') {
      const roomSrc = ctx.createBufferSource();
      roomSrc.buffer = this.createNoiseBuffer(ctx, 5, 'brown');
      roomSrc.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 420;

      const roomGain = ctx.createGain();
      roomGain.gain.value = 0.22;

      roomSrc.connect(lowpass);
      lowpass.connect(roomGain);
      roomGain.connect(master);
      roomSrc.start();

      // Soft clock tick & occasional page turn whisper
      const pageTimer = window.setInterval(() => {
        if (!this.ctx || !this.masterGain || this.activeMode !== 'biblioteca') return;
        const now = this.ctx.currentTime;
        const rustle = this.ctx.createBufferSource();
        rustle.buffer = this.createNoiseBuffer(this.ctx, 0.28, 'pink');
        const bp = this.ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 2100;
        const env = this.ctx.createGain();
        env.gain.setValueAtTime(0.001, now);
        env.gain.linearRampToValueAtTime(0.05, now + 0.06);
        env.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
        rustle.connect(bp);
        bp.connect(env);
        env.connect(this.masterGain);
        rustle.start(now);
        rustle.stop(now + 0.28);
      }, 5200);

      this.cleanupNodes.push(() => {
        window.clearInterval(pageTimer);
        roomSrc.stop();
        roomSrc.disconnect();
        master.disconnect();
      });
    } else if (mode === 'piano') {
      // Melancholic nocturnal D minor / A minor progression
      const progressions = [
        [293.66, 349.23, 440.0], // Dm
        [261.63, 329.63, 392.0], // C
        [233.08, 293.66, 349.23], // Bb
        [220.0, 261.63, 329.63], // Am
      ];
      let step = 0;

      const playChord = () => {
        if (!this.ctx || !this.masterGain || this.activeMode !== 'piano') return;
        const chord = progressions[step % progressions.length];
        step += 1;
        const now = this.ctx.currentTime;

        chord.forEach((freq, idx) => {
          if (!this.ctx || !this.masterGain) return;
          const osc = this.ctx.createOscillator();
          const subOsc = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();

          osc.type = 'sine';
          osc.frequency.value = freq;
          subOsc.type = 'triangle';
          subOsc.frequency.value = freq * 0.5;

          filter.type = 'lowpass';
          filter.frequency.value = 900;

          const startOffset = idx * 0.22;
          env.gain.setValueAtTime(0.0001, now + startOffset);
          env.gain.linearRampToValueAtTime(0.11, now + startOffset + 0.14);
          env.gain.exponentialRampToValueAtTime(0.0008, now + startOffset + 3.4);

          osc.connect(filter);
          subOsc.connect(filter);
          filter.connect(env);
          env.connect(this.masterGain);

          osc.start(now + startOffset);
          subOsc.start(now + startOffset);
          osc.stop(now + startOffset + 3.5);
          subOsc.stop(now + startOffset + 3.5);
        });
      };

      playChord();
      const timer = window.setInterval(playChord, 3800);

      this.cleanupNodes.push(() => {
        window.clearInterval(timer);
        master.disconnect();
      });
    }
  }
}

export const ambientAudio = new AmbientSoundEngine();
