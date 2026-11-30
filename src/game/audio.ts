import { assetUrl } from './assets';
import type { SoundEvent } from './types';

const AMBIENT_TRACK_URL = assetUrl('assets/aistudio/Red_Dust_Echoes_42e38bd7.mp3');
const FX_IMPACT_URL = assetUrl('assets/audio/fx_impact.mp3');
const FX_PULSE_URL = assetUrl('assets/audio/fx_pulse.mp3');
const FX_SWELL_URL = assetUrl('assets/audio/fx_swell.mp3');

const AMBIENT_BASE_VOLUME = 0.32;
const AMBIENT_DUCKED_VOLUME = 0.13;

const NARRATION_CLIP_MATCHERS: Array<{ match: RegExp; url: string }> = [
  // Chapter briefings (Transition Overlay + Journey Map)
  { match: /Chapter One: The Great Voyage|Released from the ovarian follicle/i, url: assetUrl('assets/audio/ch1_briefing.mp3') },
  { match: /Chapter Two: Molecular Fusion|Sperm IZUMO1 surface proteins/i, url: assetUrl('assets/audio/ch2_briefing.mp3') },
  { match: /Chapter Three: Cellular Blossom|As the fertilized zygote replicates DNA/i, url: assetUrl('assets/audio/ch3_briefing.mp3') },
  { match: /Chapter Four: The Neural Zipper|Following gastrulation into three germ layers/i, url: assetUrl('assets/audio/ch4_briefing.mp3') },
  { match: /Chapter Five: Living Architecture|During weeks five and six, cerebral hemispheres/i, url: assetUrl('assets/audio/ch5_briefing.mp3') },
  { match: /Chapter Six: Sculpting Life|Programmed cell apoptosis clears interdigital/i, url: assetUrl('assets/audio/ch6_briefing.mp3') },

  // Live in-game milestone cues
  { match: /Cervical mucus cleared/i, url: assetUrl('assets/audio/ch1_mucus_cleared.mp3') },
  { match: /Approaching the fallopian ampulla/i, url: assetUrl('assets/audio/ch1_ampulla_ahead.mp3') },
  { match: /All receptors paired/i, url: assetUrl('assets/audio/ch2_receptors_paired.mp3') },
  { match: /Zona pellucida hardening/i, url: assetUrl('assets/audio/ch2_zona_hardening.mp3') },
  { match: /reaches the 4-cell stage/i, url: assetUrl('assets/audio/ch3_cleavage_4.mp3') },
  { match: /reaches the 8-cell stage/i, url: assetUrl('assets/audio/ch3_cleavage_8.mp3') },
  { match: /reaches the 16-cell stage/i, url: assetUrl('assets/audio/ch3_cleavage_16.mp3') },
  { match: /Blastocyst successfully implanted/i, url: assetUrl('assets/audio/ch3_blastocyst_implanted.mp3') },
  { match: /Rising hCG Confirmed/i, url: assetUrl('assets/audio/ch3_hcg_confirmed.mp3') },
  { match: /Neural tube fully sealed/i, url: assetUrl('assets/audio/ch4_neural_sealed.mp3') },
  { match: /First Embryonic Heartbeat Established/i, url: assetUrl('assets/audio/ch4_first_heartbeat.mp3') },
  { match: /Brain Vesicles fully established/i, url: assetUrl('assets/audio/ch5_brain_formed.mp3') },
  { match: /Optic & Otic Buds fully established/i, url: assetUrl('assets/audio/ch5_optic_formed.mp3') },
  { match: /4-Chamber Heart fully established/i, url: assetUrl('assets/audio/ch5_heart_formed.mp3') },
  { match: /Limb & Liver Buds fully established/i, url: assetUrl('assets/audio/ch5_limb_formed.mp3') },
  { match: /Fingers separated by programmed apoptosis/i, url: assetUrl('assets/audio/ch6_digits_sculpted.mp3') },

  // Chapter clear, victory & defeat cues
  { match: /The Great Voyage complete/i, url: assetUrl('assets/audio/ch1_complete.mp3') },
  { match: /Molecular Fusion complete/i, url: assetUrl('assets/audio/ch2_complete.mp3') },
  { match: /Cellular Blossom complete/i, url: assetUrl('assets/audio/ch3_complete.mp3') },
  { match: /The Neural Zipper complete/i, url: assetUrl('assets/audio/ch4_complete.mp3') },
  { match: /Living Architecture complete/i, url: assetUrl('assets/audio/ch5_complete.mp3') },
  { match: /Fetal awakening complete/i, url: assetUrl('assets/audio/victory_finale.mp3') },
  { match: /Cellular integrity depleted/i, url: assetUrl('assets/audio/defeat_retry.mp3') },
];

export function resolveNarrationClipUrl(text: string): string | null {
  for (let i = 0; i < NARRATION_CLIP_MATCHERS.length; i++) {
    if (NARRATION_CLIP_MATCHERS[i].match.test(text)) {
      return NARRATION_CLIP_MATCHERS[i].url;
    }
  }
  return null;
}

export class BioAudioEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private narrationEnabled = true;
  private userUnlocked = false;
  private ambientActive = false;
  private ambientTrack: HTMLAudioElement | null = null;
  private narrationSpeaking = false;
  private lastSpokenText = '';
  private lastSpokenAt = 0;
  private lastFxPulseAt = 0;
  private voiceAudio: HTMLAudioElement | null = null;
  private audioCache = new Map<string, HTMLAudioElement>();

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopNarration();
      this.pauseAmbientTrack();
    } else if (this.ambientActive && this.userUnlocked) {
      this.playAmbientTrack();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setNarrationEnabled(enabled: boolean): void {
    this.narrationEnabled = enabled;
    if (!enabled) {
      this.stopNarration();
    }
  }

  isNarrationEnabled(): boolean {
    return this.narrationEnabled;
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    this.userUnlocked = true;
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
        } catch {
          this.ctx = null;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    if (this.ambientActive) {
      this.playAmbientTrack();
    }
  }

  // Loop user's "Red Dust Echoes" ambient soundtrack with automatic ducking during narration
  setAmbientPlaying(playing: boolean): void {
    this.ambientActive = playing;
    if (!playing || this.muted) {
      this.pauseAmbientTrack();
      return;
    }
    if (this.userUnlocked) {
      this.playAmbientTrack();
    }
  }

  private ensureAmbientTrack(): HTMLAudioElement | null {
    if (typeof Audio === 'undefined') return null;
    if (!this.ambientTrack) {
      const el = new Audio(AMBIENT_TRACK_URL);
      el.loop = true;
      el.preload = 'auto';
      el.volume = this.narrationSpeaking ? AMBIENT_DUCKED_VOLUME : AMBIENT_BASE_VOLUME;
      this.ambientTrack = el;
    }
    return this.ambientTrack;
  }

  private syncAmbientVolume(): void {
    if (!this.ambientTrack) return;
    this.ambientTrack.volume = this.narrationSpeaking ? AMBIENT_DUCKED_VOLUME : AMBIENT_BASE_VOLUME;
  }

  private playAmbientTrack(): void {
    const track = this.ensureAmbientTrack();
    if (!track || this.muted) return;
    this.syncAmbientVolume();
    if (track.paused) {
      void track.play().catch(() => {
        // Autoplay blocked before user gesture; will start on next gesture via unlock()
      });
    }
  }

  private pauseAmbientTrack(): void {
    if (!this.ambientTrack) return;
    try {
      this.ambientTrack.pause();
    } catch {
      // ignore
    }
  }

  private playFxClip(url: string, volume: number): void {
    if (this.muted || !this.userUnlocked || typeof Audio === 'undefined') return;
    try {
      const el = new Audio(url);
      el.volume = Math.max(0, Math.min(1, volume));
      void el.play().catch(() => {
        // ignore playback errors
      });
    } catch {
      // ignore
    }
  }

  // Strictly play user's recorded studio English narration MP3s (zero browser TTS fallback!)
  speak(text: string, interrupt = true): void {
    if (this.muted || !this.narrationEnabled || typeof window === 'undefined' || typeof Audio === 'undefined') return;
    if (!text.trim()) return;

    const clipUrl = resolveNarrationClipUrl(text);
    if (!clipUrl) {
      // Never fall back to robotic browser speechSynthesis
      return;
    }

    const now = Date.now();
    if (!interrupt && clipUrl === this.lastSpokenText && now - this.lastSpokenAt < 4500) {
      return;
    }
    this.lastSpokenText = clipUrl;
    this.lastSpokenAt = now;

    try {
      if (this.voiceAudio) {
        this.voiceAudio.pause();
        this.voiceAudio.currentTime = 0;
      }
      let el = this.audioCache.get(clipUrl);
      if (!el) {
        el = new Audio(clipUrl);
        el.preload = 'auto';
        this.audioCache.set(clipUrl, el);
      }
      el.currentTime = 0;
      el.volume = 0.96;
      el.onended = () => {
        if (this.voiceAudio === el) {
          this.narrationSpeaking = false;
          this.syncAmbientVolume();
        }
      };
      this.voiceAudio = el;
      this.narrationSpeaking = true;
      this.syncAmbientVolume();
      void el.play().catch(() => {
        this.narrationSpeaking = false;
        this.syncAmbientVolume();
      });
    } catch {
      this.narrationSpeaking = false;
      this.syncAmbientVolume();
    }
  }

  stopNarration(): void {
    this.narrationSpeaking = false;
    this.syncAmbientVolume();
    if (this.voiceAudio) {
      try {
        this.voiceAudio.pause();
        this.voiceAudio.currentTime = 0;
      } catch {
        // ignore
      }
    }
  }

  playBatch(events: SoundEvent[]): void {
    if (this.muted || events.length === 0) return;
    for (let i = 0; i < events.length; i++) {
      this.play(events[i]);
    }
  }

  play(event: SoundEvent): void {
    if (this.muted) return;
    const nowMs = Date.now();

    // Layer sliced "Red Dust Echoes" organic FX stingers on major moments
    if (event.type === 'lock' || event.type === 'strand_clear') {
      this.playFxClip(FX_IMPACT_URL, 0.44);
    } else if (event.type === 'surge' && nowMs - this.lastFxPulseAt > 1400) {
      this.lastFxPulseAt = nowMs;
      this.playFxClip(FX_PULSE_URL, 0.36);
    } else if (event.type === 'chapter_clear' || event.type === 'victory') {
      this.playFxClip(FX_SWELL_URL, 0.56);
    }

    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const jitter = 0.93 + Math.random() * 0.14;

    switch (event.type) {
      case 'surge':
        this.tone(ctx, now, 'sine', 210 * jitter, 430 * jitter, 0.14, 0.13);
        this.tone(ctx, now + 0.02, 'triangle', 320 * jitter, 180 * jitter, 0.12, 0.07);
        break;
      case 'pickup':
        this.tone(ctx, now, 'sine', 520 * jitter, 790 * jitter, 0.11, 0.1);
        break;
      case 'rotate':
        this.tone(ctx, now, 'triangle', 410 * jitter, 540 * jitter, 0.07, 0.08);
        break;
      case 'strand_clear':
        this.chord(ctx, now, [440, 554.37, 659.25, 880], 0.36, 0.09);
        break;
      case 'lock':
        this.tone(ctx, now, 'sine', 440 * jitter, 660 * jitter, 0.18, 0.15);
        this.tone(ctx, now + 0.08, 'triangle', 660 * jitter, 880 * jitter, 0.22, 0.11);
        break;
      case 'deflect':
        this.tone(ctx, now, 'triangle', 620 * jitter, 310 * jitter, 0.12, 0.13);
        break;
      case 'divide':
        this.tone(ctx, now, 'sine', 330 * jitter, 495 * jitter, 0.14, 0.12);
        this.tone(ctx, now + 0.06, 'sine', 495 * jitter, 660 * jitter, 0.14, 0.1);
        break;
      case 'hcg':
        this.tone(ctx, now, 'sine', 580 * jitter, 770 * jitter, 0.12, 0.11);
        break;
      case 'zip':
        this.tone(ctx, now, 'sine', 460 * jitter, 690 * jitter, 0.16, 0.13);
        this.tone(ctx, now + 0.05, 'triangle', 740 * jitter, 940 * jitter, 0.12, 0.09);
        break;
      case 'heartbeat':
        this.tone(ctx, now, 'sine', 98 * jitter, 50, 0.15, 0.24);
        this.tone(ctx, now + 0.15, 'sine', 114 * jitter, 56, 0.13, 0.18);
        break;
      case 'sculpt':
        this.tone(ctx, now, 'sine', 680 * jitter, 980 * jitter, 0.11, 0.1);
        break;
      case 'hurt':
        this.tone(ctx, now, 'sawtooth', 170 * jitter, 68, 0.22, 0.16);
        this.tone(ctx, now + 0.03, 'triangle', 124, 58, 0.2, 0.15);
        break;
      case 'chapter_clear':
        this.chord(ctx, now, [392, 493.88, 587.33, 783.99], 0.48, 0.1);
        break;
      case 'victory':
        this.chord(ctx, now, [261.63, 329.63, 392.0, 523.25], 0.42, 0.1);
        this.chord(ctx, now + 0.34, [293.66, 369.99, 440.0, 587.33], 0.42, 0.1);
        this.chord(ctx, now + 0.68, [329.63, 415.3, 493.88, 659.25], 0.72, 0.11);
        break;
      case 'defeat':
        this.tone(ctx, now, 'triangle', 260, 195, 0.24, 0.13);
        this.tone(ctx, now + 0.2, 'triangle', 195, 130, 0.38, 0.13);
        break;
    }
  }

  destroy(): void {
    this.pauseAmbientTrack();
    this.stopNarration();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }

  private tone(
    ctx: AudioContext,
    startTime: number,
    type: OscillatorType,
    freqStart: number,
    freqEnd: number,
    duration: number,
    peakGain: number
  ): void {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(30, freqStart), startTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), startTime + duration);
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    } catch {
      // ignore
    }
  }

  private chord(ctx: AudioContext, startTime: number, freqs: number[], duration: number, gainEach: number): void {
    for (let i = 0; i < freqs.length; i++) {
      this.tone(ctx, startTime + i * 0.03, 'sine', freqs[i], freqs[i] * 1.005, duration, gainEach);
    }
  }
}
