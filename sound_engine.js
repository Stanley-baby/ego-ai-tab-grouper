(() => {
  const VALID_MODES = new Set(["off", "soft", "crisp"]);
  const VALID_PALETTES = new Set(["botanical", "glass", "nothing", "retro"]);

  // Distinct acoustic shaping between "soft" (warm felt/waterdrop) and "crisp" (tactile mechanical/glass)
  const MODE_SHAPING = {
    off: {
      gain: 0,
      waveForce: null,
      overtoneWaveForce: null,
      overtoneMul: 0,
      filterMul: 1,
      filterQMul: 1,
      attackMul: 1,
      decayMul: 1,
      pitchMul: 1,
      transientMul: 0,
      transientFreqMul: 1,
    },
    soft: {
      gain: 0.6,
      waveForce: "sine",
      overtoneWaveForce: "sine",
      overtoneMul: 0.35,
      filterMul: 0.48,
      filterQMul: 0.65,
      attackMul: 3.4,
      decayMul: 1.42,
      pitchMul: 0.86,
      transientMul: 0,
      transientFreqMul: 0.72,
    },
    crisp: {
      gain: 0.96,
      waveForce: null,
      overtoneWaveForce: "triangle",
      overtoneMul: 1.9,
      filterMul: 1.7,
      filterQMul: 1.38,
      attackMul: 0.42,
      decayMul: 0.58,
      pitchMul: 1.14,
      transientMul: 2.4,
      transientFreqMul: 1.45,
    },
  };

  // Distinct acoustic identity per palette:
  // botanical = warm wooden marimba, glass = airy crystalline harmonic,
  // nothing = crisp micro-click pulse, retro = damped analog Braun dial.
  const PALETTE_PROFILES = {
    botanical: {
      wave: "sine",
      overtoneWave: "triangle",
      overtoneRatio: 2.0,
      overtoneMix: 0.14,
      filterHz: 1850,
      filterQ: 0.7,
      pitchMul: 0.94,
      decayMul: 1.06,
      clickHz: 920,
      clickDur: 0.022,
      noiseMix: 0.03,
    },
    glass: {
      wave: "sine",
      overtoneWave: "sine",
      overtoneRatio: 2.5,
      overtoneMix: 0.24,
      filterHz: 4600,
      filterQ: 0.9,
      pitchMul: 1.08,
      decayMul: 1.24,
      clickHz: 1380,
      clickDur: 0.026,
      noiseMix: 0.015,
    },
    nothing: {
      wave: "triangle",
      overtoneWave: "square",
      overtoneRatio: 2.0,
      overtoneMix: 0.08,
      filterHz: 3400,
      filterQ: 1.35,
      pitchMul: 1.14,
      decayMul: 0.72,
      clickHz: 1680,
      clickDur: 0.014,
      noiseMix: 0.075,
    },
    retro: {
      wave: "triangle",
      overtoneWave: "sine",
      overtoneRatio: 1.5,
      overtoneMix: 0.18,
      filterHz: 1550,
      filterQ: 1.6,
      pitchMul: 0.88,
      decayMul: 0.96,
      clickHz: 780,
      clickDur: 0.02,
      noiseMix: 0.055,
    },
  };

  let sharedCtx = null;
  let cachedNoiseBuf = null;
  const lastPlayedAt = new Map();

  function normalizeSoundMode(raw) {
    return VALID_MODES.has(raw) ? raw : "soft";
  }

  function normalizeSoundPalette(raw) {
    return VALID_PALETTES.has(raw) ? raw : "botanical";
  }

  function getAudioContextCtor() {
    if (typeof globalThis === "undefined") return null;
    return globalThis.AudioContext || globalThis.webkitAudioContext || null;
  }

  function ensureContext() {
    const Ctor = getAudioContextCtor();
    if (!Ctor) return null;
    if (!sharedCtx || sharedCtx.state === "closed") {
      sharedCtx = new Ctor();
      cachedNoiseBuf = null;
    }
    if (sharedCtx.state === "suspended" && typeof sharedCtx.resume === "function") {
      sharedCtx.resume().catch(() => {});
    }
    return sharedCtx;
  }

  function getNoiseBuffer(ctx) {
    if (cachedNoiseBuf && cachedNoiseBuf.sampleRate === ctx.sampleRate) {
      return cachedNoiseBuf;
    }
    const len = Math.max(128, Math.floor(ctx.sampleRate * 0.04));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      // Exponentially tapered white noise for clean tactile transients
      const env = Math.pow(1 - i / len, 2.2);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    cachedNoiseBuf = buf;
    return buf;
  }

  function scheduleTone(ctx, dest, opts) {
    const {
      startTime,
      freq,
      endFreq = freq,
      duration = 0.09,
      attack = 0.004,
      gain = 0.12,
      profile,
      shaping = MODE_SHAPING.soft,
      waveOverride = null,
    } = opts;
    if (gain <= 0.0005 || freq <= 20) return;

    const scaledDur = Math.max(0.018, duration * shaping.decayMul);
    const scaledAttack = Math.max(0.0012, Math.min(attack * shaping.attackMul, scaledDur * 0.42));
    const filterHz = Math.max(420, Math.min(11000, profile.filterHz * shaping.filterMul));
    const filterQ = Math.max(0.45, Math.min(4.2, profile.filterQ * shaping.filterQMul));

    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = waveOverride || shaping.waveForce || profile.wave;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), startTime + scaledDur);
    }

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(filterHz, startTime);
    filter.Q.setValueAtTime(filterQ, startTime);

    amp.gain.setValueAtTime(0.0001, startTime);
    amp.gain.linearRampToValueAtTime(gain, startTime + scaledAttack);
    amp.gain.exponentialRampToValueAtTime(0.0001, startTime + scaledDur);

    osc.connect(filter);
    filter.connect(amp);
    amp.connect(dest);

    osc.start(startTime);
    osc.stop(startTime + scaledDur + 0.015);
    osc.onended = () => {
      try {
        osc.disconnect();
        filter.disconnect();
        amp.disconnect();
      } catch {}
    };

    // Subtle harmonic shimmer matching palette character & mode shaping
    const effectiveOvertoneMix = profile.overtoneMix * shaping.overtoneMul;
    if (effectiveOvertoneMix > 0.01 && scaledDur >= 0.03) {
      const overOsc = ctx.createOscillator();
      const overAmp = ctx.createGain();
      overOsc.type = shaping.overtoneWaveForce || profile.overtoneWave;
      overOsc.frequency.setValueAtTime(freq * profile.overtoneRatio, startTime);
      if (endFreq !== freq) {
        overOsc.frequency.exponentialRampToValueAtTime(
          Math.max(40, endFreq * profile.overtoneRatio),
          startTime + scaledDur
        );
      }
      const overGain = Math.min(0.35, gain * effectiveOvertoneMix);
      const overDur = Math.max(0.016, scaledDur * 0.68);
      overAmp.gain.setValueAtTime(0.0001, startTime);
      overAmp.gain.linearRampToValueAtTime(overGain, startTime + Math.min(scaledAttack, overDur * 0.3));
      overAmp.gain.exponentialRampToValueAtTime(0.0001, startTime + overDur);

      overOsc.connect(overAmp);
      overAmp.connect(filter);
      overOsc.start(startTime);
      overOsc.stop(startTime + overDur + 0.012);
      overOsc.onended = () => {
        try {
          overOsc.disconnect();
          overAmp.disconnect();
        } catch {}
      };
    }
  }

  function scheduleTransient(ctx, dest, startTime, gain, profile, shaping = MODE_SHAPING.soft) {
    const effMix = profile.noiseMix * shaping.transientMul;
    if (gain <= 0.0005 || effMix <= 0.001) return;
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(Math.min(9500, profile.clickHz * shaping.transientFreqMul), startTime);
    bp.Q.setValueAtTime(2.6, startTime);

    const amp = ctx.createGain();
    const dur = Math.max(0.008, profile.clickDur * (shaping.decayMul < 1 ? 0.72 : 1));
    amp.gain.setValueAtTime(Math.max(0.0001, Math.min(0.42, gain * effMix * 3.8)), startTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, startTime + dur);

    src.connect(bp);
    bp.connect(amp);
    amp.connect(dest);

    src.start(startTime);
    src.stop(startTime + dur + 0.008);
    src.onended = () => {
      try {
        src.disconnect();
        bp.disconnect();
        amp.disconnect();
      } catch {}
    };
  }

  function getCueMinIntervalMs(cue) {
    if (cue === "tick") return 28;
    if (cue === "countdown_tick") return 250;
    return 60;
  }

  function play(cue, { palette = "botanical", mode = "soft", step = 0 } = {}) {
    const cleanMode = normalizeSoundMode(mode);
    if (cleanMode === "off") return false;
    const cleanPalette = normalizeSoundPalette(palette);
    const profile = PALETTE_PROFILES[cleanPalette];
    const shaping = MODE_SHAPING[cleanMode] || MODE_SHAPING.soft;
    const masterGain = shaping.gain;
    if (masterGain <= 0) return false;

    const nowMs = Date.now();
    const prevMs = lastPlayedAt.get(cue) || 0;
    if (nowMs - prevMs < getCueMinIntervalMs(cue)) return false;
    lastPlayedAt.set(cue, nowMs);

    const ctx = ensureContext();
    if (!ctx) return false;

    const t0 = ctx.currentTime + 0.004;
    const p = profile.pitchMul * shaping.pitchMul;
    const d = profile.decayMul;

    const out = ctx.createGain();
    out.gain.setValueAtTime(masterGain, t0);
    out.connect(ctx.destination);

    let totalDur = 0.3;

    switch (cue) {
      case "tick": {
        scheduleTransient(ctx, out, t0, 0.14, profile, shaping);
        scheduleTone(ctx, out, {
          startTime: t0,
          freq: profile.clickHz * 0.62 * shaping.pitchMul,
          endFreq: profile.clickHz * 0.44 * shaping.pitchMul,
          duration: Math.max(0.02, profile.clickDur * 1.4),
          attack: 0.0022,
          gain: cleanMode === "soft" ? 0.065 : 0.095,
          profile,
          shaping,
        });
        totalDur = 0.09;
        break;
      }

      case "preview_sample": {
        if (cleanMode === "soft") {
          // Warm mellow waterdrop / felt-marimba two-note bloom
          scheduleTone(ctx, out, {
            startTime: t0,
            freq: 440.0 * p,
            endFreq: 452.0 * p,
            duration: 0.13 * d,
            attack: 0.005,
            gain: 0.11,
            profile,
            shaping,
          });
          scheduleTone(ctx, out, {
            startTime: t0 + 0.098,
            freq: 554.37 * p,
            duration: 0.21 * d,
            attack: 0.006,
            gain: 0.12,
            profile,
            shaping,
          });
          totalDur = 0.46;
        } else {
          // Crisp tactile double-click + bright crystalline chime
          scheduleTransient(ctx, out, t0, 0.18, profile, shaping);
          scheduleTone(ctx, out, {
            startTime: t0,
            freq: 783.99 * p,
            endFreq: 880.0 * p,
            duration: 0.065 * d,
            attack: 0.002,
            gain: 0.125,
            profile,
            shaping,
          });
          scheduleTransient(ctx, out, t0 + 0.056, 0.14, profile, shaping);
          scheduleTone(ctx, out, {
            startTime: t0 + 0.056,
            freq: 1174.66 * p,
            duration: 0.12 * d,
            attack: 0.002,
            gain: 0.135,
            profile,
            shaping,
          });
          totalDur = 0.24;
        }
        break;
      }

      case "scan_start": {
        scheduleTransient(ctx, out, t0, 0.12, profile, shaping);
        scheduleTone(ctx, out, {
          startTime: t0,
          freq: 392.0 * p,
          endFreq: 587.33 * p,
          duration: 0.115 * d,
          attack: 0.005,
          gain: 0.115,
          profile,
          shaping,
        });
        scheduleTone(ctx, out, {
          startTime: t0 + 0.058,
          freq: 783.99 * p,
          duration: 0.095 * d,
          attack: 0.004,
          gain: 0.08,
          profile,
          shaping,
        });
        totalDur = 0.28;
        break;
      }

      case "preview_ready": {
        scheduleTransient(ctx, out, t0, 0.09, profile, shaping);
        scheduleTone(ctx, out, {
          startTime: t0,
          freq: 523.25 * p,
          duration: 0.12 * d,
          attack: 0.004,
          gain: 0.125,
          profile,
          shaping,
        });
        scheduleTone(ctx, out, {
          startTime: t0 + (cleanMode === "crisp" ? 0.064 : 0.092),
          freq: 659.25 * p,
          duration: 0.19 * d,
          attack: 0.005,
          gain: 0.14,
          profile,
          shaping,
        });
        totalDur = 0.42;
        break;
      }

      case "countdown_tick": {
        // Gentle rising urgency for final 3, 2, 1 seconds
        const urgencyIndex = step === 1 ? 2 : step === 2 ? 1 : 0;
        const baseFreq = [587.33, 659.25, 783.99][urgencyIndex] * p;
        const vol = [0.095, 0.11, 0.13][urgencyIndex];
        scheduleTransient(ctx, out, t0, 0.15, profile, shaping);
        scheduleTone(ctx, out, {
          startTime: t0,
          freq: baseFreq,
          endFreq: baseFreq * 0.96,
          duration: 0.068 * d,
          attack: 0.0025,
          gain: vol,
          profile,
          shaping,
        });
        totalDur = 0.18;
        break;
      }

      case "apply_done": {
        // Warm ascending triad (C5 -> E5 -> G5)
        const notes = [523.25, 659.25, 783.99];
        const gap = cleanMode === "crisp" ? 0.056 : 0.082;
        notes.forEach((f, idx) => {
          if (idx === 0) scheduleTransient(ctx, out, t0, 0.09, profile, shaping);
          scheduleTone(ctx, out, {
            startTime: t0 + idx * gap,
            freq: f * p,
            duration: (idx === 2 ? 0.28 : 0.14) * d,
            attack: 0.004,
            gain: idx === 2 ? 0.15 : 0.115,
            profile,
            shaping,
          });
        });
        totalDur = 0.62;
        break;
      }

      case "undo_done": {
        // Soft descending resolution (E5 -> C5)
        scheduleTone(ctx, out, {
          startTime: t0,
          freq: 659.25 * p,
          duration: 0.1 * d,
          attack: 0.004,
          gain: 0.11,
          profile,
          shaping,
        });
        scheduleTone(ctx, out, {
          startTime: t0 + (cleanMode === "crisp" ? 0.06 : 0.086),
          freq: 493.88 * p,
          duration: 0.17 * d,
          attack: 0.004,
          gain: 0.12,
          profile,
          shaping,
        });
        totalDur = 0.38;
        break;
      }

      case "pause": {
        scheduleTransient(ctx, out, t0, 0.1, profile, shaping);
        scheduleTone(ctx, out, {
          startTime: t0,
          freq: 440.0 * p,
          endFreq: 349.23 * p,
          duration: 0.095 * d,
          attack: 0.003,
          gain: 0.095,
          profile,
          shaping,
        });
        totalDur = 0.24;
        break;
      }

      case "error": {
        // Restrained low double-pulse (never harsh)
        scheduleTone(ctx, out, {
          startTime: t0,
          freq: 293.66 * p,
          duration: 0.085,
          attack: 0.004,
          gain: 0.12,
          profile,
          shaping,
          waveOverride: cleanMode === "soft" ? "sine" : "triangle",
        });
        scheduleTone(ctx, out, {
          startTime: t0 + 0.095,
          freq: 233.08 * p,
          duration: 0.14,
          attack: 0.004,
          gain: 0.13,
          profile,
          shaping,
          waveOverride: cleanMode === "soft" ? "sine" : "triangle",
        });
        totalDur = 0.36;
        break;
      }

      default:
        return false;
    }

    setTimeout(() => {
      try {
        out.disconnect();
      } catch {}
    }, Math.ceil((totalDur * Math.max(1, shaping.decayMul) + 0.14) * 1000));

    return true;
  }

  const api = {
    VALID_MODES: Array.from(VALID_MODES),
    VALID_PALETTES: Array.from(VALID_PALETTES),
    PALETTE_PROFILES,
    MODE_SHAPING,
    normalizeSoundMode,
    normalizeSoundPalette,
    play,
  };

  if (typeof globalThis !== "undefined") {
    globalThis.EgoSoundEngine = api;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
