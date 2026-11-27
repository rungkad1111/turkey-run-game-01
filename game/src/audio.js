// All sound is synthesised with WebAudio — no audio files, no network.
// The context is created on the first user gesture; until then every call is
// a silent no-op, so screenshots and headless runs stay quiet and safe.

function noteFrequency(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function createAudio() {
  let context = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  // A cheerful autumn chase tune: Tom's theme, in A minor pentatonic.
  const MELODY = [69, 72, 76, 79, 76, 72, 69, 67, 69, 72, 76, 79, 81, 79, 76, 72];
  const BASS = [45, 45, 52, 50, 45, 45, 52, 50, 45, 45, 52, 50, 43, 43, 50, 50];

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume().catch(() => {});
      return context;
    }
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      context = new AudioContextClass();
      return context;
    } catch {
      return null;
    }
  }

  function tone({ midi, at = 0, length = 0.12, type = 'triangle', volume = 0.16, slideTo = null }) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + at;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(noteFrequency(midi), start);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(noteFrequency(slideTo), start + length);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + length + 0.05);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  function noise({ at = 0, length = 0.15, volume = 0.2, lowpass = 1200 }) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + at;
      const size = Math.max(1, Math.floor(ctx.sampleRate * length));
      const buffer = ctx.createBuffer(1, size, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < size; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / size);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
      source.connect(filter).connect(gain).connect(ctx.destination);
      source.start(start);
    } catch {
      // Sound is garnish: never let it break the game.
    }
  }

  return {
    /** Call once from a user gesture so the browser unlocks sound. */
    unlock() {
      ensure();
    },
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      if (muted) this.stopMusic();
      return muted;
    },
    gobble() {
      // Tom's signature: three quick descending clucks.
      tone({ midi: 79, length: 0.07, type: 'square', volume: 0.1, slideTo: 74 });
      tone({ midi: 76, at: 0.08, length: 0.07, type: 'square', volume: 0.1, slideTo: 71 });
      tone({ midi: 74, at: 0.16, length: 0.1, type: 'square', volume: 0.11, slideTo: 69 });
    },
    jump() {
      tone({ midi: 64, length: 0.12, type: 'sine', volume: 0.12, slideTo: 79 });
    },
    land() {
      noise({ length: 0.06, volume: 0.08, lowpass: 500 });
    },
    pickup() {
      tone({ midi: 88, length: 0.08, type: 'sine', volume: 0.14 });
      tone({ midi: 93, at: 0.07, length: 0.12, type: 'sine', volume: 0.14 });
    },
    drumstick() {
      [88, 93, 96, 100].forEach((midi, i) => tone({ midi, at: i * 0.06, length: 0.12, type: 'triangle', volume: 0.15 }));
    },
    dash() {
      noise({ length: 0.28, volume: 0.16, lowpass: 2600 });
      tone({ midi: 57, length: 0.22, type: 'sawtooth', volume: 0.05, slideTo: 81 });
    },
    hit() {
      noise({ length: 0.22, volume: 0.28, lowpass: 900 });
      tone({ midi: 50, length: 0.3, type: 'sawtooth', volume: 0.14, slideTo: 38 });
    },
    slip() {
      tone({ midi: 76, length: 0.3, type: 'sine', volume: 0.12, slideTo: 55 });
    },
    farmerShout() {
      tone({ midi: 62, length: 0.1, type: 'square', volume: 0.12, slideTo: 66 });
      tone({ midi: 66, at: 0.1, length: 0.16, type: 'square', volume: 0.12, slideTo: 60 });
    },
    spotted() {
      tone({ midi: 82, length: 0.09, type: 'square', volume: 0.12 });
      tone({ midi: 82, at: 0.11, length: 0.14, type: 'square', volume: 0.12 });
    },
    fanfare() {
      [69, 73, 76, 81, 84, 88].forEach((midi, i) => tone({ midi, at: i * 0.11, length: 0.3, type: 'triangle', volume: 0.16 }));
      tone({ midi: 45, at: 0, length: 0.8, type: 'sine', volume: 0.1 });
    },
    caught() {
      [72, 70, 67, 64, 60].forEach((midi, i) => tone({ midi, at: i * 0.16, length: 0.22, type: 'sawtooth', volume: 0.1 }));
    },
    click() {
      tone({ midi: 84, length: 0.05, type: 'sine', volume: 0.1 });
    },
    startMusic() {
      if (muted || musicTimer !== null) return;
      if (!ensure()) return;
      musicStep = 0;
      musicTimer = window.setInterval(() => {
        if (muted) return;
        const step = musicStep % 16;
        tone({ midi: MELODY[step], length: 0.16, type: 'triangle', volume: 0.05 });
        if (step % 2 === 0) tone({ midi: BASS[step], length: 0.22, type: 'sine', volume: 0.06 });
        musicStep += 1;
      }, 190);
    },
    stopMusic() {
      if (musicTimer !== null) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
  };
}
