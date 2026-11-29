/**
 * Centralised audio for ECOQUEST.
 *
 * One engine only: the Web Audio API. Phaser's sound manager is deliberately
 * not used for music or UI effects, so there is never a second audio graph
 * competing for the same channels or ignoring the user's volume settings.
 *
 * All audio is **original and generated procedurally** (oscillators + gain
 * envelopes). No third-party music or sample is downloaded, so the project
 * ships with no unclear audio licence. The trade-off is documented in
 * `.docs/AUDIO_SYSTEM.md`: this is a designed placeholder that can be replaced
 * by licensed stems without changing the public manager API.
 *
 * The manager is defensive: if `AudioContext` is unavailable (SSR, jsdom, very
 * old browser) every method is a safe no-op instead of throwing.
 */

export type MusicCategory = "menu" | "map" | "game";

export type SfxName =
  | "click"
  | "navigate"
  | "select"
  | "discover"
  | "npc"
  | "panelOpen"
  | "success"
  | "error"
  | "missionComplete";

export interface AudioPreferences {
  musicEnabled: boolean;
  sfxEnabled: boolean;
  /** 0–100. */
  musicVolume: number;
  /** 0–100. */
  sfxVolume: number;
}

interface ToneStep {
  /** Semitone offset from the sequence root. */
  offset: number;
  /** Seconds after the sequence start. */
  at: number;
  /** Seconds. */
  duration: number;
  gain: number;
}

interface MusicProfile {
  root: number;
  noteMs: number;
  drone: number[];
  /** Pentatonic pattern, semitone offsets. */
  pattern: number[];
  wave: OscillatorType;
  padGain: number;
}

const MUSIC_PROFILES: Record<MusicCategory, MusicProfile> = {
  menu: {
    root: 196,
    noteMs: 560,
    drone: [0, 7],
    pattern: [0, 7, 12, 7, 3, 10, 7, 3],
    wave: "sine",
    padGain: 0.05,
  },
  map: {
    root: 174.61,
    noteMs: 640,
    drone: [0, 7],
    pattern: [0, 5, 9, 12, 9, 5, 7, 12],
    wave: "triangle",
    padGain: 0.045,
  },
  game: {
    root: 220,
    noteMs: 480,
    drone: [0, 5],
    pattern: [0, 3, 7, 10, 12, 10, 7, 3],
    wave: "sine",
    padGain: 0.04,
  },
};

const SFX_STEPS: Record<SfxName, ToneStep[]> = {
  click: [{ offset: 0, at: 0, duration: 0.05, gain: 0.35 }],
  navigate: [
    { offset: 0, at: 0, duration: 0.05, gain: 0.32 },
    { offset: 4, at: 0.05, duration: 0.07, gain: 0.32 },
  ],
  select: [
    { offset: 0, at: 0, duration: 0.06, gain: 0.36 },
    { offset: 7, at: 0.06, duration: 0.09, gain: 0.34 },
  ],
  discover: [
    { offset: 0, at: 0, duration: 0.08, gain: 0.35 },
    { offset: 5, at: 0.07, duration: 0.09, gain: 0.33 },
    { offset: 10, at: 0.15, duration: 0.16, gain: 0.3 },
  ],
  npc: [
    { offset: -5, at: 0, duration: 0.07, gain: 0.3 },
    { offset: 0, at: 0.07, duration: 0.09, gain: 0.3 },
  ],
  panelOpen: [
    { offset: -12, at: 0, duration: 0.09, gain: 0.28 },
    { offset: 0, at: 0.08, duration: 0.14, gain: 0.3 },
  ],
  success: [
    { offset: 0, at: 0, duration: 0.1, gain: 0.34 },
    { offset: 4, at: 0.09, duration: 0.1, gain: 0.34 },
    { offset: 7, at: 0.18, duration: 0.2, gain: 0.32 },
  ],
  error: [
    { offset: 0, at: 0, duration: 0.11, gain: 0.3 },
    { offset: -5, at: 0.1, duration: 0.16, gain: 0.28 },
  ],
  missionComplete: [
    { offset: 0, at: 0, duration: 0.12, gain: 0.34 },
    { offset: 4, at: 0.11, duration: 0.12, gain: 0.34 },
    { offset: 7, at: 0.22, duration: 0.12, gain: 0.34 },
    { offset: 12, at: 0.33, duration: 0.3, gain: 0.32 },
  ],
};

/** SFX roots sit in a comfortable mid range and never overlap the music pads. */
const SFX_ROOT = 392;

interface ActiveMusic {
  category: MusicCategory;
  gain: GainNode;
  drones: OscillatorNode[];
  timer: number | null;
}

function midiToFrequency(root: number, semitones: number): number {
  return root * Math.pow(2, semitones / 12);
}

function clampVolume(value: number): number {
  if (Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

/** Perceptual curve: keeps the low end usable instead of dropping off a cliff. */
function volumeCurve(value: number, ceiling: number): number {
  const normalized = clampVolume(value) / 100;
  return Math.pow(normalized, 1.6) * ceiling;
}

type AudioContextConstructor = new () => AudioContext;

function resolveAudioContext(): AudioContextConstructor | null {
  if (typeof window === "undefined") return null;
  const scoped = window as unknown as {
    AudioContext?: AudioContextConstructor;
    webkitAudioContext?: AudioContextConstructor;
  };
  return scoped.AudioContext ?? scoped.webkitAudioContext ?? null;
}

export class AudioManager {
  private context: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private active: ActiveMusic | null = null;
  private desired: MusicCategory | null = null;
  private preferences: AudioPreferences = {
    musicEnabled: true,
    sfxEnabled: true,
    musicVolume: 45,
    sfxVolume: 70,
  };
  private unlocked = false;

  /** True when the current environment exposes the Web Audio API. */
  get isSupported(): boolean {
    return resolveAudioContext() !== null;
  }

  /** True once a user gesture has allowed playback. */
  get isUnlocked(): boolean {
    return this.unlocked;
  }

  get currentTrack(): MusicCategory | null {
    return this.active?.category ?? null;
  }

  /** Lazily creates the audio graph. Returns null when unsupported. */
  private ensureContext(): AudioContext | null {
    if (this.context) return this.context;
    const Ctor = resolveAudioContext();
    if (!Ctor) return null;
    try {
      const context = new Ctor();
      const musicBus = context.createGain();
      const sfxBus = context.createGain();
      musicBus.connect(context.destination);
      sfxBus.connect(context.destination);
      this.context = context;
      this.musicBus = musicBus;
      this.sfxBus = sfxBus;
      this.applyVolumes();
    } catch {
      this.context = null;
      return null;
    }
    return this.context;
  }

  /**
   * Must be called from a user gesture before audible playback. Browsers block
   * audio until then; pending music starts automatically once unlocked.
   */
  unlock(): void {
    const context = this.ensureContext();
    if (!context) return;
    if (context.state === "suspended") {
      void context.resume().catch(() => undefined);
    }
    const firstUnlock = !this.unlocked;
    this.unlocked = true;
    if (firstUnlock && this.desired && this.preferences.musicEnabled) {
      this.startMusic(this.desired);
    }
  }

  setPreferences(preferences: AudioPreferences): void {
    const musicWasEnabled = this.preferences.musicEnabled;
    this.preferences = {
      musicEnabled: preferences.musicEnabled,
      sfxEnabled: preferences.sfxEnabled,
      musicVolume: clampVolume(preferences.musicVolume),
      sfxVolume: clampVolume(preferences.sfxVolume),
    };
    this.applyVolumes();

    if (!this.preferences.musicEnabled && this.active) {
      this.stopMusic();
    } else if (this.preferences.musicEnabled && !musicWasEnabled && this.desired && this.unlocked) {
      this.startMusic(this.desired);
    }
  }

  private applyVolumes(): void {
    if (!this.context) return;
    const now = this.context.currentTime;
    this.musicBus?.gain.setTargetAtTime(volumeCurve(this.preferences.musicVolume, 0.6), now, 0.05);
    this.sfxBus?.gain.setTargetAtTime(volumeCurve(this.preferences.sfxVolume, 0.8), now, 0.05);
  }

  /**
   * Requests a music category. Repeated requests for the same category are
   * ignored, which is what prevents duplicate overlapping loops when React
   * re-renders or the user navigates back and forth.
   */
  playMusic(category: MusicCategory): void {
    this.desired = category;
    if (!this.preferences.musicEnabled) {
      if (this.active) this.stopMusic();
      return;
    }
    if (!this.unlocked) return;
    if (this.active?.category === category) return;
    this.startMusic(category);
  }

  stopMusic(): void {
    const active = this.active;
    if (!active) return;
    this.active = null;
    if (active.timer !== null) window.clearInterval(active.timer);
    const context = this.context;
    if (!context) return;
    const now = context.currentTime;
    const fade = 0.35;
    active.gain.gain.cancelScheduledValues(now);
    active.gain.gain.setValueAtTime(active.gain.gain.value, now);
    active.gain.gain.linearRampToValueAtTime(0.0001, now + fade);
    for (const drone of active.drones) {
      try {
        drone.stop(now + fade + 0.05);
      } catch {
        /* already stopped */
      }
    }
    window.setTimeout(() => {
      try {
        active.gain.disconnect();
      } catch {
        /* already disconnected */
      }
    }, (fade + 0.2) * 1000);
  }

  private startMusic(category: MusicCategory): void {
    const context = this.ensureContext();
    if (!context || !this.musicBus) return;
    this.stopMusic();

    const profile = MUSIC_PROFILES[category];
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.linearRampToValueAtTime(1, context.currentTime + 0.9);
    gain.connect(this.musicBus);

    const drones: OscillatorNode[] = [];
    for (const [index, offset] of profile.drone.entries()) {
      const oscillator = context.createOscillator();
      oscillator.type = "sine";
      oscillator.frequency.value = midiToFrequency(profile.root, offset);
      const droneGain = context.createGain();
      droneGain.gain.value = profile.padGain * (index === 0 ? 1 : 0.6);
      const filter = context.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 700;
      oscillator.connect(droneGain);
      droneGain.connect(filter);
      filter.connect(gain);
      oscillator.start();
      drones.push(oscillator);
    }

    const barSeconds = (profile.noteMs * profile.pattern.length) / 1000;
    const scheduleBar = (): void => {
      const startsAt = context.currentTime + 0.08;
      profile.pattern.forEach((offset, index) => {
        const noteStart = startsAt + (index * profile.noteMs) / 1000;
        const noteGain = context.createGain();
        const duration = Math.max(0.12, (profile.noteMs * 1.6) / 1000);
        noteGain.gain.setValueAtTime(0.0001, noteStart);
        noteGain.gain.linearRampToValueAtTime(0.075, noteStart + 0.04);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, noteStart + duration);
        const oscillator = context.createOscillator();
        oscillator.type = profile.wave;
        oscillator.frequency.value = midiToFrequency(profile.root, offset + 12);
        oscillator.connect(noteGain);
        noteGain.connect(gain);
        oscillator.start(noteStart);
        oscillator.stop(noteStart + duration + 0.05);
      });
    };

    scheduleBar();
    const timer = window.setInterval(scheduleBar, barSeconds * 1000);
    this.active = { category, gain, drones, timer };
  }

  playSfx(name: SfxName): void {
    if (!this.preferences.sfxEnabled) return;
    this.playSequence(name, SFX_ROOT, this.sfxBus);
  }

  /** Plays a short explicit sample even when SFX are muted (used by settings). */
  previewSfx(name: SfxName = "success"): void {
    this.unlock();
    this.playSequence(name, SFX_ROOT, this.sfxBus);
  }

  /** Plays a four-second music phrase through the music bus as a preview. */
  previewMusic(category: MusicCategory = "menu"): void {
    this.unlock();
    const context = this.ensureContext();
    if (!context || !this.musicBus) return;
    const profile = MUSIC_PROFILES[category];
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, context.currentTime);
    gain.gain.linearRampToValueAtTime(1, context.currentTime + 0.15);
    gain.connect(this.musicBus);

    const startsAt = context.currentTime + 0.05;
    profile.pattern.slice(0, 6).forEach((offset, index) => {
      const noteStart = startsAt + (index * profile.noteMs) / 1000;
      const duration = Math.max(0.14, (profile.noteMs * 1.5) / 1000);
      const noteGain = context.createGain();
      noteGain.gain.setValueAtTime(0.0001, noteStart);
      noteGain.gain.linearRampToValueAtTime(0.09, noteStart + 0.04);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, noteStart + duration);
      const oscillator = context.createOscillator();
      oscillator.type = profile.wave;
      oscillator.frequency.value = midiToFrequency(profile.root, offset + 12);
      oscillator.connect(noteGain);
      noteGain.connect(gain);
      oscillator.start(noteStart);
      oscillator.stop(noteStart + duration + 0.05);
    });

    window.setTimeout(() => {
      try {
        gain.disconnect();
      } catch {
        /* already disconnected */
      }
    }, 4200);
  }

  private playSequence(name: SfxName, root: number, bus: GainNode | null): void {
    if (!bus) {
      const context = this.ensureContext();
      if (!context) return;
      bus = this.sfxBus;
      if (!bus) return;
    }
    const context = this.context;
    if (!context) return;
    const steps = SFX_STEPS[name];
    const now = context.currentTime + 0.01;
    for (const step of steps) {
      const start = now + step.at;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "triangle";
      oscillator.frequency.value = midiToFrequency(root, step.offset);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(step.gain, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + step.duration);
      oscillator.connect(gain);
      gain.connect(bus);
      oscillator.start(start);
      oscillator.stop(start + step.duration + 0.03);
    }
  }

  /** Stops playback, clears timers and releases the audio context. */
  dispose(): void {
    this.stopMusic();
    this.desired = null;
    this.unlocked = false;
    const context = this.context;
    this.context = null;
    this.musicBus = null;
    this.sfxBus = null;
    if (context) {
      void context.close().catch(() => undefined);
    }
  }
}

/** Single shared audio engine for the whole application. */
export const audioManager = new AudioManager();