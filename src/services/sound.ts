/**
 * Pure Web Audio API 8-bit retro sound synthesizer for PokéMath.
 * Zero external audio files required.
 */

class RetroSoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume = 0.12,
    delay = 0,
    slideToFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(20, slideToFreq),
        now + duration
      );
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private playNoise(duration: number, volume = 0.12, delay = 0) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    noise.start(now);
    noise.stop(now + duration);
  }

  public playClick() {
    this.playTone(680, 0.055, 'square', 0.08, 0, 920);
  }

  public playKeyPress() {
    this.playTone(520, 0.045, 'triangle', 0.11, 0, 660);
  }

  public playDelete() {
    this.playTone(340, 0.06, 'triangle', 0.1, 0, 220);
  }

  public playAttack() {
    // Punchy tackle + impact burst
    this.playTone(320, 0.09, 'sawtooth', 0.11, 0, 740);
    this.playNoise(0.11, 0.14, 0.07);
    this.playTone(180, 0.14, 'square', 0.12, 0.08, 95);
  }

  public playCrit() {
    // Super-fast golden arpeggio + mega hit!
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, i) => {
      this.playTone(f, 0.07, 'square', 0.11, i * 0.038);
    });
    this.playNoise(0.14, 0.16, 0.14);
    this.playTone(260, 0.18, 'sawtooth', 0.12, 0.15, 110);
  }

  public playWrong() {
    // Sympathetic soft boing (never harsh)
    this.playTone(310, 0.14, 'triangle', 0.12, 0, 220);
    this.playTone(230, 0.22, 'triangle', 0.12, 0.14, 165);
  }

  public playEnemyHit() {
    this.playNoise(0.1, 0.13, 0);
    this.playTone(210, 0.15, 'square', 0.11, 0.03, 95);
  }

  public playKO() {
    // Classic retro power-down slide + impact thump
    this.playTone(620, 0.28, 'square', 0.13, 0, 110);
    this.playNoise(0.18, 0.16, 0.18);
    this.playTone(130, 0.28, 'sawtooth', 0.12, 0.22, 55);
  }

  public playPokeballThrow() {
    this.playTone(360, 0.18, 'sine', 0.1, 0, 880);
    this.playTone(880, 0.14, 'sine', 0.08, 0.18, 420);
  }

  public playPokeballWiggle() {
    this.playTone(440, 0.07, 'square', 0.08, 0, 520);
    this.playTone(520, 0.08, 'square', 0.07, 0.08, 390);
  }

  public playCatchSuccess() {
    // Iconic joyful 4-note capture fanfare!
    this.playTone(523.25, 0.11, 'square', 0.11, 0.0);
    this.playTone(659.25, 0.11, 'square', 0.11, 0.12);
    this.playTone(783.99, 0.11, 'square', 0.11, 0.24);
    this.playTone(1046.5, 0.42, 'square', 0.13, 0.36);
    this.playTone(523.25, 0.42, 'triangle', 0.1, 0.36);
  }

  public playShinySparkle() {
    const sparkle = [1046.5, 1318.5, 1567.98, 2093.0, 1567.98, 2637.0];
    sparkle.forEach((freq, idx) => {
      this.playTone(freq, 0.12, 'triangle', 0.11, idx * 0.065);
    });
  }

  public playLevelUp() {
    const melody = [523.25, 587.33, 659.25, 783.99, 1046.5];
    melody.forEach((freq, idx) => {
      this.playTone(freq, idx === melody.length - 1 ? 0.32 : 0.09, 'square', 0.1, idx * 0.08);
    });
  }

  public playEvolutionTick(step: number) {
    const base = 320 + Math.min(step, 16) * 35;
    this.playTone(base, 0.08, 'square', 0.09, 0, base * 1.15);
  }

  public playEvolutionComplete() {
    // Grand celebratory evolution fanfare!
    const notes: [number, number, number][] = [
      [523.25, 0.12, 0.0],
      [523.25, 0.12, 0.13],
      [523.25, 0.12, 0.26],
      [659.25, 0.18, 0.39],
      [783.99, 0.18, 0.58],
      [1046.5, 0.55, 0.77],
    ];
    for (const [f, d, t] of notes) {
      this.playTone(f, d, 'square', 0.12, t);
      this.playTone(f / 2, d, 'triangle', 0.09, t);
    }
  }

  public playTitleUnlock() {
    const notes = [659.25, 783.99, 987.77, 1318.5];
    notes.forEach((f, i) => {
      this.playTone(f, i === 3 ? 0.35 : 0.1, 'triangle', 0.12, i * 0.085);
    });
  }

  public playHeal() {
    // Classic Pokémon Center 5-note melody!
    const notes: [number, number, number][] = [
      [987.77, 0.14, 0.0],
      [987.77, 0.14, 0.16],
      [987.77, 0.14, 0.32],
      [783.99, 0.16, 0.48],
      [1318.51, 0.36, 0.66],
    ];
    for (const [f, d, t] of notes) {
      this.playTone(f, d, 'triangle', 0.13, t);
    }
  }
}

export const sound = new RetroSoundEngine();
