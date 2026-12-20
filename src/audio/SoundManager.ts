export class SoundManager {
  private ctx: AudioContext | null = null;
  private sirenOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private sirenTimer = 0;
  private sirenHigh = false;
  private sirenActive = false;

  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;

  public unlock(): void {
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      // Ignore audio errors on restricted devices
    }
  }

  private ensureContext(): AudioContext | null {
    try {
      if (!this.ctx) return null;
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number,
    delay = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch {
      // Ignore audio scheduling error
    }
  }

  public playPickup(): void {
    this.tone(420, 740, 0.09, 'triangle', 0.12);
    this.tone(740, 980, 0.08, 'sine', 0.08, 0.05);
  }

  public playCash(): void {
    this.tone(880, 1175, 0.1, 'triangle', 0.13);
    this.tone(1175, 1760, 0.18, 'sine', 0.14, 0.09);
  }

  public playAlarm(): void {
    for (let i = 0; i < 4; i++) {
      this.tone(920, 620, 0.18, 'sawtooth', 0.1, i * 0.24);
      this.tone(620, 920, 0.18, 'sawtooth', 0.1, i * 0.24 + 0.12);
    }
  }

  public playLockpick(): void {
    this.tone(640, 520, 0.05, 'square', 0.06);
    this.tone(980, 1120, 0.05, 'triangle', 0.07, 0.08);
  }

  public playDrill(): void {
    this.tone(140, 210, 0.14, 'sawtooth', 0.08);
    this.tone(190, 130, 0.12, 'square', 0.05, 0.06);
  }

  public playCrash(): void {
    this.tone(160, 42, 0.24, 'sawtooth', 0.16);
    this.tone(90, 30, 0.28, 'square', 0.1, 0.02);
  }

  public playUiClick(): void {
    this.tone(520, 420, 0.045, 'sine', 0.07);
  }

  public playBust(): void {
    this.tone(320, 220, 0.2, 'sawtooth', 0.14);
    this.tone(220, 120, 0.35, 'sawtooth', 0.16, 0.18);
  }

  public setSirenActive(active: boolean): void {
    this.sirenActive = active;
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      if (active && !this.sirenOsc) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = 660;
        gain.gain.value = 0.032;
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        this.sirenOsc = osc;
        this.sirenGain = gain;
      } else if (!active && this.sirenOsc) {
        this.sirenOsc.stop();
        this.sirenOsc.disconnect();
        this.sirenGain?.disconnect();
        this.sirenOsc = null;
        this.sirenGain = null;
      }
    } catch {
      this.sirenOsc = null;
      this.sirenGain = null;
    }
  }

  public updateEngineSound(active: boolean, speedRatio: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    try {
      if (active) {
        if (!this.engineOsc) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.value = 55;
          gain.gain.value = 0.03;
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          this.engineOsc = osc;
          this.engineGain = gain;
        }
        const ratio = Math.min(1, Math.max(0, speedRatio));
        this.engineOsc.frequency.setTargetAtTime(52 + ratio * 115, ctx.currentTime, 0.08);
        if (this.engineGain) {
          this.engineGain.gain.setTargetAtTime(0.025 + ratio * 0.04, ctx.currentTime, 0.08);
        }
      } else if (this.engineOsc) {
        this.engineOsc.stop();
        this.engineOsc.disconnect();
        this.engineGain?.disconnect();
        this.engineOsc = null;
        this.engineGain = null;
      }
    } catch {
      this.engineOsc = null;
      this.engineGain = null;
    }
  }

  public update(dt: number): void {
    if (!this.sirenActive || !this.sirenOsc || !this.ctx) return;
    this.sirenTimer += dt;
    if (this.sirenTimer >= 0.36) {
      this.sirenTimer = 0;
      this.sirenHigh = !this.sirenHigh;
      try {
        this.sirenOsc.frequency.setTargetAtTime(this.sirenHigh ? 880 : 620, this.ctx.currentTime, 0.04);
      } catch {
        // Ignore
      }
    }
  }
}
