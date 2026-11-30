// Tiny synthesized sounds with the Web Audio API — no audio files, no network.
// A short blip for a pickup, a low thud for a hit, a warm chord for a build,
// a soft chime at dawn. Created lazily on the first user gesture.
export function createAudio() {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, when) {
    const audio = ensure();
    if (!audio || !enabled) return;
    const t0 = audio.currentTime + (when || 0);
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    pickup() {
      tone(660, 0.12, 'sine', 0.1);
      tone(880, 0.14, 'sine', 0.08, 0.06);
    },
    hit() {
      tone(110, 0.25, 'sawtooth', 0.16);
      tone(70, 0.3, 'square', 0.1, 0.02);
    },
    build() {
      tone(392, 0.15, 'triangle', 0.12);
      tone(523, 0.15, 'triangle', 0.12, 0.09);
      tone(659, 0.22, 'triangle', 0.12, 0.18);
    },
    eat() {
      tone(520, 0.1, 'sine', 0.09);
      tone(700, 0.12, 'sine', 0.08, 0.07);
    },
    dawn() {
      tone(523, 0.4, 'sine', 0.08);
      tone(659, 0.4, 'sine', 0.08, 0.15);
      tone(784, 0.6, 'sine', 0.08, 0.3);
    },
    night() {
      tone(220, 0.5, 'sine', 0.07);
      tone(165, 0.6, 'sine', 0.07, 0.2);
    },
    win() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'triangle', 0.1, i * 0.13));
    },
    lose() {
      [330, 262, 196, 131].forEach((f, i) => tone(f, 0.4, 'sine', 0.09, i * 0.16));
    },
    toggle() {
      enabled = !enabled;
      return enabled;
    },
  };
}
