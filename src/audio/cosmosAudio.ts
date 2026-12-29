// Pure Web Audio API MCU Cosmic Ambient + Subtle Hindu Tanpura Jawari Synth
// Zero external audio files; muted by default until user enables audio.

const MCU_CHORDS: number[][] = [
  [146.83, 220.0, 329.63, 440.0], // D sus2 (Mystic Cosmic Open 5th)
  [116.54, 174.61, 220.0, 329.63], // Bb Maj7(#11) (Signature Marvel bVI Awe)
  [130.81, 196.0, 293.66, 329.63], // C add9 (Soaring Galactic Horizon)
  [110.0, 220.0, 293.66, 329.63], // A sus4 -> resolves to D Tanpura center
];

// D Lydian / Raag Yaman upper cosmic shimmer palette
const CELESTIAL_SCALE = [587.33, 659.25, 739.99, 880.0, 987.77, 1108.73, 1174.66];
// Cyclic 4-string Tanpura pluck pitches: Pa (A2) -> Sa (D3) -> Sa (D3) -> Sa_low (D2)
const TANPURA_STRINGS = [110.0, 146.83, 146.83, 73.42];

function createSpaceReverbImpulse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.floor(sampleRate * durationSec);
  const impulse = ctx.createBuffer(2, length, sampleRate);

  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < length; i++) {
      const t = i / length;
      const env = Math.pow(1 - t, decay) * Math.min(1, i / (sampleRate * 0.045));
      const white = Math.random() * 2 - 1;
      // Soft dark-cathedral low-pass damping for lush deep-space tail
      lp = lp * 0.78 + white * 0.22;
      data[i] = lp * env;
    }
  }
  return impulse;
}

class CosmosAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private dryBus: GainNode | null = null;
  private reverbBus: AudioNode | null = null;

  private persistentOscs: OscillatorNode[] = [];
  private padVoicePairs: Array<{ a: OscillatorNode; b: OscillatorNode }> = [];

  private chordTimer: number | undefined;
  private shimmerTimer: number | undefined;
  private tanpuraTimer: number | undefined;

  private chordIndex = 0;
  private tanpuraStep = 0;
  private initializedGraph = false;
  private enabled = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;

      const ctx = new AudioCtx();
      this.ctx = ctx;

      // Gentle master limiter to guarantee zero clipping across layered swells
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;
      compressor.attack.value = 0.02;
      compressor.release.value = 0.25;

      const master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(compressor);
      compressor.connect(ctx.destination);
      this.masterGain = master;

      const dry = ctx.createGain();
      dry.gain.value = 0.76;
      dry.connect(master);
      this.dryBus = dry;

      // 4.2s lush stereo deep-space convolution reverb
      const convolver = ctx.createConvolver();
      convolver.buffer = createSpaceReverbImpulse(ctx, 4.2, 2.7);
      const wet = ctx.createGain();
      wet.gain.value = 0.48;
      convolver.connect(wet);
      wet.connect(master);
      this.reverbBus = convolver;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private buildAmbientBed(ctx: AudioContext): void {
    if (this.initializedGraph || !this.dryBus || !this.reverbBus) return;
    this.initializedGraph = true;
    const now = ctx.currentTime;

    // ========================================================================
    // 1. SUBTLE HINDU TANPURA JAWARI BUZZ (Key of D — warm & delicate)
    // ========================================================================
    const tanpuraFilter = ctx.createBiquadFilter();
    tanpuraFilter.type = 'lowpass';
    tanpuraFilter.frequency.value = 380;
    tanpuraFilter.Q.value = 2.4;

    const tanpuraGain = ctx.createGain();
    tanpuraGain.gain.value = 0.017; // Very subtle foundational hum

    tanpuraFilter.connect(tanpuraGain);
    tanpuraGain.connect(this.dryBus);
    tanpuraGain.connect(this.reverbBus);

    const tanpuraLfo = ctx.createOscillator();
    const tanpuraLfoGain = ctx.createGain();
    tanpuraLfo.frequency.value = 0.11;
    tanpuraLfoGain.gain.value = 95;
    tanpuraLfo.connect(tanpuraLfoGain);
    tanpuraLfoGain.connect(tanpuraFilter.frequency);
    tanpuraLfo.start(now);
    this.persistentOscs.push(tanpuraLfo);

    const tanpuraSpecs: Array<{ f: number; type: OscillatorType; detune: number }> = [
      { f: 73.42, type: 'triangle', detune: -1.5 }, // Low Sa (D2)
      { f: 110.0, type: 'sine', detune: 1.2 }, // Pa (A2)
      { f: 146.83, type: 'sawtooth', detune: -2.4 }, // Sa (D3) jawari buzz
      { f: 146.83, type: 'sawtooth', detune: 2.4 }, // Twin detuned Sa for natural beating
    ];

    for (const spec of tanpuraSpecs) {
      const osc = ctx.createOscillator();
      osc.type = spec.type;
      osc.frequency.value = spec.f;
      osc.detune.value = spec.detune;
      osc.connect(tanpuraFilter);
      osc.start(now);
      this.persistentOscs.push(osc);
    }

    // ========================================================================
    // 2. CINEMATIC MCU COSMIC ORCHESTRAL SHIMMER PAD (Evolving 4-Chord Swell)
    // ========================================================================
    // Deep Hans-Zimmer / Avengers space sub-pedal (D1 + D2)
    const subFilter = ctx.createBiquadFilter();
    subFilter.type = 'lowpass';
    subFilter.frequency.value = 135;
    const subGain = ctx.createGain();
    subGain.gain.value = 0.055;
    subFilter.connect(subGain);
    subGain.connect(this.dryBus);

    for (const subFreq of [36.71, 73.42]) {
      const subOsc = ctx.createOscillator();
      subOsc.type = 'sine';
      subOsc.frequency.value = subFreq;
      subOsc.connect(subFilter);
      subOsc.start(now);
      this.persistentOscs.push(subOsc);
    }

    // Wide stereo sweeping orchestral pad bus
    const padFilterL = ctx.createBiquadFilter();
    padFilterL.type = 'lowpass';
    padFilterL.frequency.value = 540;
    padFilterL.Q.value = 0.9;

    const padFilterR = ctx.createBiquadFilter();
    padFilterR.type = 'lowpass';
    padFilterR.frequency.value = 600;
    padFilterR.Q.value = 0.9;

    const panL = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const panR = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (panL) panL.pan.value = -0.42;
    if (panR) panR.pan.value = 0.42;

    const padMaster = ctx.createGain();
    padMaster.gain.value = 0.032;

    if (panL && panR) {
      padFilterL.connect(panL);
      padFilterR.connect(panR);
      panL.connect(padMaster);
      panR.connect(padMaster);
    } else {
      padFilterL.connect(padMaster);
      padFilterR.connect(padMaster);
    }

    // Feed lushly into space reverb + light dry presence
    padMaster.connect(this.reverbBus);
    const padDry = ctx.createGain();
    padDry.gain.value = 0.35;
    padMaster.connect(padDry);
    padDry.connect(this.dryBus);

    // 15-second slow breathing filter sweep for IMAX cosmic swells
    const padLfo = ctx.createOscillator();
    const padLfoGainL = ctx.createGain();
    const padLfoGainR = ctx.createGain();
    padLfo.frequency.value = 0.065;
    padLfoGainL.gain.value = 320;
    padLfoGainR.gain.value = -290;
    padLfo.connect(padLfoGainL);
    padLfo.connect(padLfoGainR);
    padLfoGainL.connect(padFilterL.frequency);
    padLfoGainR.connect(padFilterR.frequency);
    padLfo.start(now);
    this.persistentOscs.push(padLfo);

    // 4 stereo voice pairs (detuned saw + triangle) smoothly gliding across MCU_CHORDS
    const initialChord = MCU_CHORDS[0];
    this.padVoicePairs = initialChord.map((freq) => {
      const a = ctx.createOscillator();
      const b = ctx.createOscillator();
      a.type = 'sawtooth';
      b.type = 'triangle';
      a.frequency.value = freq;
      b.frequency.value = freq;
      a.detune.value = -7;
      b.detune.value = 7;
      a.connect(padFilterL);
      b.connect(padFilterR);
      a.start(now);
      b.start(now);
      this.persistentOscs.push(a, b);
      return { a, b };
    });
  }

  private startSchedulers(): void {
    this.stopSchedulers();

    // Rotate MCU cosmic chords smoothly every 10 seconds with 4-second glide
    this.chordTimer = window.setInterval(() => {
      if (!this.enabled || !this.ctx || this.padVoicePairs.length === 0) return;
      this.chordIndex = (this.chordIndex + 1) % MCU_CHORDS.length;
      const chord = MCU_CHORDS[this.chordIndex];
      const now = this.ctx.currentTime;
      for (let i = 0; i < this.padVoicePairs.length; i++) {
        const targetFreq = chord[i] ?? chord[0];
        this.padVoicePairs[i].a.frequency.exponentialRampToValueAtTime(targetFreq, now + 4.0);
        this.padVoicePairs[i].b.frequency.exponentialRampToValueAtTime(targetFreq, now + 4.0);
      }
    }, 10000);

    // Subtle 4-string Hindu Tanpura gentle pluck cycle every 1.75s
    this.tanpuraTimer = window.setInterval(() => {
      if (!this.enabled || !this.ctx || !this.reverbBus || !this.dryBus) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const freq = TANPURA_STRINGS[this.tanpuraStep % TANPURA_STRINGS.length];
      this.tanpuraStep++;

      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(freq * 3.1, now);
      filter.frequency.exponentialRampToValueAtTime(freq * 1.6, now + 1.5);
      filter.Q.value = 3.5;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.011, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.reverbBus);
      gain.connect(this.dryBus);
      osc.start(now);
      osc.stop(now + 1.7);
    }, 1750);

    // Ethereal D-Lydian / Raag Yaman celestial shimmer notes cascading into space reverb
    this.shimmerTimer = window.setInterval(() => {
      if (!this.enabled || !this.ctx || !this.reverbBus) return;
      const ctx = this.ctx;
      const now = ctx.currentTime;
      const freq = CELESTIAL_SCALE[Math.floor(Math.random() * CELESTIAL_SCALE.length)];

      const osc = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const gain = ctx.createGain();
      const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;

      osc.type = 'sine';
      overtone.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      overtone.frequency.setValueAtTime(freq * 2, now);

      const overtoneGain = ctx.createGain();
      overtoneGain.gain.value = 0.22;

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.016, now + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);

      if (panner) {
        panner.pan.value = (Math.random() - 0.5) * 1.4;
        gain.connect(panner);
        panner.connect(this.reverbBus);
      } else {
        gain.connect(this.reverbBus);
      }

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 2.7);
      overtone.stop(now + 2.7);
    }, 3600);
  }

  private stopSchedulers(): void {
    if (this.chordTimer !== undefined) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = undefined;
    }
    if (this.shimmerTimer !== undefined) {
      window.clearInterval(this.shimmerTimer);
      this.shimmerTimer = undefined;
    }
    if (this.tanpuraTimer !== undefined) {
      window.clearInterval(this.tanpuraTimer);
      this.tanpuraTimer = undefined;
    }
  }

  public enable(): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    this.enabled = true;

    this.buildAmbientBed(ctx);
    this.startSchedulers();

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.88, now, 0.45);
  }

  public disable(): void {
    this.enabled = false;
    this.stopSchedulers();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.0001, now, 0.25);
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public playHover(): void {
    if (!this.enabled || !this.ctx || !this.dryBus || !this.reverbBus) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const freq = CELESTIAL_SCALE[Math.floor(Math.random() * CELESTIAL_SCALE.length)];
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.008, now + 0.2);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.022, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

    osc.connect(gain);
    gain.connect(this.dryBus);
    gain.connect(this.reverbBus);
    osc.start(now);
    osc.stop(now + 0.35);
  }

  public playClick(): void {
    if (!this.enabled || !this.ctx || !this.dryBus || !this.reverbBus) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(293.66, now); // D4
    osc.frequency.exponentialRampToValueAtTime(587.33, now + 0.14); // D5

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    osc.connect(gain);
    gain.connect(this.dryBus);
    gain.connect(this.reverbBus);
    osc.start(now);
    osc.stop(now + 0.28);
  }

  public playWarp(): void {
    if (!this.enabled || !this.ctx || !this.dryBus || !this.reverbBus) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;

    // 1. Deep cinematic gravitational sub-drop (D2 -> D1)
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(73.42, now);
    sub.frequency.exponentialRampToValueAtTime(36.71, now + 1.05);

    subGain.gain.setValueAtTime(0.0001, now);
    subGain.gain.linearRampToValueAtTime(0.14, now + 0.22);
    subGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.12);

    sub.connect(subGain);
    subGain.connect(this.dryBus);
    sub.start(now);
    sub.stop(now + 1.15);

    // 2. Relativistic wormhole air/plasma whoosh through stereo reverb
    const bufferSize = Math.floor(ctx.sampleRate * 1.1);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * 0.45;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 2.8;
    filter.frequency.setValueAtTime(180, now);
    filter.frequency.exponentialRampToValueAtTime(1650, now + 0.45);
    filter.frequency.exponentialRampToValueAtTime(240, now + 1.08);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.0001, now);
    nGain.gain.linearRampToValueAtTime(0.065, now + 0.28);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.08);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.dryBus);
    nGain.connect(this.reverbBus);
    noise.start(now);
    noise.stop(now + 1.1);
  }

  public dispose(): void {
    this.stopSchedulers();
    for (const osc of this.persistentOscs) {
      try {
        osc.stop();
      } catch {
        // ignore
      }
    }
    this.persistentOscs = [];
    this.padVoicePairs = [];
    this.initializedGraph = false;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}

export const cosmosAudio = new CosmosAudioEngine();
