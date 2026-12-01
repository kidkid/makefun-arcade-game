// Ember Harvest — all sound is synthesized with WebAudio: no audio files.
// Short oscillator blips with a gain envelope; nothing is loaded over the network.
export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
  }

  // Create the AudioContext on the first user gesture (browsers block it before then).
  ensure() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.context = new Ctor();
    } catch {
      this.context = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // One envelope-shaped tone: frequency slides from `from` to `to` over `seconds`.
  tone(from, to, seconds, type, volume, delay = 0) {
    if (this.muted || !this.context) return;
    try {
      const now = this.context.currentTime + delay;
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + seconds);
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
      osc.connect(gain);
      gain.connect(this.context.destination);
      osc.start(now);
      osc.stop(now + seconds + 0.02);
    } catch {
      // Sound is garnish: never let a synth failure break the game.
    }
  }

  // Catch an ember: bright rising blip, pitch climbing with the combo.
  catch(combo) {
    const base = 520 + combo * 70;
    this.tone(base, base * 1.6, 0.12, 'sine', 0.16);
  }

  // Catch a cyan star-shard: a two-note chime.
  shard() {
    this.tone(880, 1320, 0.14, 'triangle', 0.18);
    this.tone(1320, 1760, 0.16, 'sine', 0.12, 0.06);
  }

  // Graze a cinder: a soft tick that rewards the near miss.
  graze() {
    this.tone(1500, 1900, 0.06, 'square', 0.05);
  }

  // Dash: a quick whoosh downwards.
  dash() {
    this.tone(300, 90, 0.18, 'sawtooth', 0.1);
  }

  // Hit a cinder: a low thud plus a falling tone.
  hit() {
    this.tone(160, 40, 0.35, 'sawtooth', 0.25);
    this.tone(90, 30, 0.4, 'sine', 0.22, 0.02);
  }

  // Wave advance: a short rising fanfare.
  wave() {
    this.tone(440, 660, 0.12, 'triangle', 0.16);
    this.tone(660, 880, 0.14, 'triangle', 0.16, 0.1);
    this.tone(880, 1174, 0.2, 'triangle', 0.16, 0.2);
  }

  // Game over: a slow descending sting.
  gameOver() {
    this.tone(392, 370, 0.3, 'triangle', 0.18);
    this.tone(311, 294, 0.3, 'triangle', 0.18, 0.28);
    this.tone(233, 196, 0.6, 'triangle', 0.2, 0.56);
  }
}
