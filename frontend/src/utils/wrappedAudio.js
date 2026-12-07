// Zero-dependency procedural Web Audio studio soundtrack in F Major 9 / D Minor 9 (100 BPM)
const STEP_MS = 150; // 16th note at 100 BPM

// F Major / D Minor pentatonic scale for cohesive UI/reveal chimes
const MELODY_HZ = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 783.99, 880.0];

// 4-bar progression: Dm9 -> Bbmaj7 -> Fmaj9 -> Cadd9
const CHORDS = [
    {
        bass: 73.42, // D2
        pad: [146.83, 220.0, 261.63, 329.63],
        arp: [440.0, 523.25, 587.33, 659.25, 880.0],
    },
    {
        bass: 58.27, // Bb1
        pad: [116.54, 174.61, 220.0, 293.66],
        arp: [349.23, 440.0, 523.25, 587.33, 698.46],
    },
    {
        bass: 87.31, // F2
        pad: [174.61, 220.0, 261.63, 329.63],
        arp: [392.0, 440.0, 523.25, 659.25, 783.99],
    },
    {
        bass: 65.41, // C2
        pad: [130.81, 196.0, 293.66, 329.63],
        arp: [392.0, 440.0, 523.25, 587.33, 659.25],
    },
];

const ARP_STEPS = new Set([0, 3, 6, 10, 12, 14]);
const ARP_PATTERN = [0, 2, 1, 3, 2, 4];

function createImpulseBuffer(audioCtx, durationSec = 1.6) {
    const sampleRate = audioCtx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const impulse = audioCtx.createBuffer(2, length, sampleRate);

    for (let ch = 0; ch < 2; ch++) {
        const data = impulse.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < length; i++) {
            const decay = Math.pow(1 - i / length, 2.7);
            const white = Math.random() * 2 - 1;
            lp = lp * 0.72 + white * 0.28;
            data[i] = lp * decay;
        }
    }
    return impulse;
}

function createNoiseBuffer(audioCtx, durationSec = 0.08) {
    const sampleRate = audioCtx.sampleRate;
    const length = Math.floor(sampleRate * durationSec);
    const buffer = audioCtx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
    }
    return buffer;
}

export function createWrappedAudioEngine() {
    let ctx = null;
    let masterGain = null;
    let compressor = null;
    let musicBus = null;
    let musicFilter = null;
    let reverbSend = null;
    let delaySend = null;
    let noiseBuffer = null;

    let seqTimer = null;
    let stepIndex = 0;
    let energy = 0;
    let ducked = false;
    let muted = false;
    let lastTickAt = 0;
    let disposed = false;

    const ensureGraph = () => {
        if (disposed || typeof window === "undefined") return null;
        if (!ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return null;
            try {
                ctx = new AudioCtx();

                compressor = ctx.createDynamicsCompressor();
                compressor.threshold.setValueAtTime(-16, ctx.currentTime);
                compressor.knee.setValueAtTime(18, ctx.currentTime);
                compressor.ratio.setValueAtTime(4, ctx.currentTime);
                compressor.attack.setValueAtTime(0.01, ctx.currentTime);
                compressor.release.setValueAtTime(0.22, ctx.currentTime);

                masterGain = ctx.createGain();
                masterGain.gain.setValueAtTime(muted ? 0 : 0.82, ctx.currentTime);

                compressor.connect(masterGain);
                masterGain.connect(ctx.destination);

                // Shared stereo reverb
                const convolver = ctx.createConvolver();
                convolver.buffer = createImpulseBuffer(ctx, 1.6);
                const reverbReturn = ctx.createGain();
                reverbReturn.gain.setValueAtTime(0.32, ctx.currentTime);
                reverbSend = ctx.createGain();
                reverbSend.gain.setValueAtTime(1, ctx.currentTime);
                reverbSend.connect(convolver);
                convolver.connect(reverbReturn);
                reverbReturn.connect(compressor);

                // Dotted-8th stereo echo bus
                const delay = ctx.createDelay(1.0);
                delay.delayTime.setValueAtTime(0.375, ctx.currentTime);
                const delayFilter = ctx.createBiquadFilter();
                delayFilter.type = "lowpass";
                delayFilter.frequency.setValueAtTime(2200, ctx.currentTime);
                const delayFeedback = ctx.createGain();
                delayFeedback.gain.setValueAtTime(0.26, ctx.currentTime);
                const delayReturn = ctx.createGain();
                delayReturn.gain.setValueAtTime(0.24, ctx.currentTime);

                delaySend = ctx.createGain();
                delaySend.gain.setValueAtTime(1, ctx.currentTime);
                delaySend.connect(delay);
                delay.connect(delayFilter);
                delayFilter.connect(delayFeedback);
                delayFeedback.connect(delay);
                delayFilter.connect(delayReturn);
                delayReturn.connect(reverbSend);
                delayReturn.connect(compressor);

                // Background music bus with warm low-pass control
                musicFilter = ctx.createBiquadFilter();
                musicFilter.type = "lowpass";
                musicFilter.frequency.setValueAtTime(1600, ctx.currentTime);
                musicFilter.Q.setValueAtTime(0.65, ctx.currentTime);

                musicBus = ctx.createGain();
                musicBus.gain.setValueAtTime(0.0001, ctx.currentTime);
                musicFilter.connect(musicBus);
                musicBus.connect(compressor);

                noiseBuffer = createNoiseBuffer(ctx, 0.08);
            } catch {
                ctx = null;
                return null;
            }
        }
        return ctx;
    };

    const syncMusicMix = () => {
        if (!ctx || !musicBus || !musicFilter) return;
        const now = ctx.currentTime;
        const targetGain = ducked ? 0.36 : 0.72;
        const baseCutoff = energy === 2 ? 2600 : energy === 1 ? 1950 : 1400;
        const targetCutoff = ducked ? 620 : baseCutoff;

        musicBus.gain.setTargetAtTime(targetGain, now, 0.18);
        musicFilter.frequency.setTargetAtTime(targetCutoff, now, 0.25);
    };

    const unlock = async () => {
        const audio = ensureGraph();
        if (!audio) return false;
        if (audio.state === "suspended") {
            try {
                await audio.resume();
            } catch {
                return false;
            }
        }
        return true;
    };

    const setMuted = (nextMuted) => {
        muted = Boolean(nextMuted);
        if (ctx && masterGain) {
            masterGain.gain.setTargetAtTime(muted ? 0 : 0.82, ctx.currentTime, 0.04);
        }
    };

    const isMuted = () => muted;

    const setDucking = (isPaused) => {
        ducked = Boolean(isPaused);
        if (seqTimer) {
            syncMusicMix();
        }
    };

    const scheduleVoice = ({
        freq,
        endFreq = null,
        type = "sine",
        startTime = 0,
        attack = 0.02,
        duration = 0.35,
        gain = 0.08,
        filterFreq = 2600,
        reverbAmt = 0.25,
        delayAmt = 0,
        dest = "sfx",
    }) => {
        const audio = ensureGraph();
        if (!audio || muted || audio.state !== "running") return;

        const now = Math.max(audio.currentTime, startTime || audio.currentTime);
        const osc = audio.createOscillator();
        const filter = audio.createBiquadFilter();
        const env = audio.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (endFreq) {
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
        }

        filter.type = "lowpass";
        filter.frequency.setValueAtTime(filterFreq, now);
        filter.Q.setValueAtTime(0.8, now);

        env.gain.setValueAtTime(0.0001, now);
        env.gain.linearRampToValueAtTime(gain, now + Math.min(attack, duration * 0.45));
        env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

        osc.connect(filter);
        filter.connect(env);

        const targetBus = dest === "music" ? musicFilter : compressor;
        if (targetBus) env.connect(targetBus);

        if (reverbAmt > 0 && reverbSend) {
            const send = audio.createGain();
            send.gain.setValueAtTime(reverbAmt, now);
            env.connect(send);
            send.connect(reverbSend);
        }

        if (delayAmt > 0 && delaySend) {
            const send = audio.createGain();
            send.gain.setValueAtTime(delayAmt, now);
            env.connect(send);
            send.connect(delaySend);
        }

        osc.start(now);
        osc.stop(now + duration + 0.05);
    };

    const scheduleShaker = (startTime, gain = 0.014) => {
        const audio = ensureGraph();
        if (!audio || !noiseBuffer || !musicFilter || muted || audio.state !== "running") return;

        const src = audio.createBufferSource();
        src.buffer = noiseBuffer;

        const hp = audio.createBiquadFilter();
        hp.type = "bandpass";
        hp.frequency.setValueAtTime(6200, startTime);
        hp.Q.setValueAtTime(1.8, startTime);

        const env = audio.createGain();
        env.gain.setValueAtTime(0.0001, startTime);
        env.gain.linearRampToValueAtTime(gain, startTime + 0.004);
        env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.026);

        src.connect(hp);
        hp.connect(env);
        env.connect(musicFilter);
        if (reverbSend) {
            const send = audio.createGain();
            send.gain.setValueAtTime(0.18, startTime);
            env.connect(send);
            send.connect(reverbSend);
        }

        src.start(startTime);
        src.stop(startTime + 0.035);
    };

    const triggerSequencerStep = () => {
        const audio = ensureGraph();
        if (!audio || muted || audio.state !== "running") return;

        const now = audio.currentTime + 0.025;
        const barIdx = Math.floor(stepIndex / 16) % CHORDS.length;
        const stepInBar = stepIndex % 16;
        const chord = CHORDS[barIdx];

        // 1. Breathing warm pad chord on bar downbeat
        if (stepInBar === 0) {
            chord.pad.forEach((hz, i) => {
                scheduleVoice({
                    freq: hz,
                    type: i % 2 === 0 ? "triangle" : "sine",
                    startTime: now,
                    attack: 0.45,
                    duration: 2.55,
                    gain: 0.026,
                    filterFreq: energy >= 2 ? 1750 : 1200,
                    reverbAmt: 0.52,
                    dest: "music",
                });
            });
        }

        // 2. Warm sub-bass pulse
        if (stepInBar === 0 || stepInBar === 10) {
            scheduleVoice({
                freq: chord.bass,
                type: "sine",
                startTime: now,
                attack: 0.025,
                duration: stepInBar === 0 ? 1.3 : 0.72,
                gain: stepInBar === 0 ? 0.095 : 0.068,
                filterFreq: 300,
                reverbAmt: 0.05,
                dest: "music",
            });
        }

        // 3. Soft groove pulse (kick + brushed shaker) when energy >= 1 and not paused
        if (!ducked && energy >= 1) {
            if (stepInBar === 0 || stepInBar === 8 || (energy >= 2 && stepInBar === 10)) {
                scheduleVoice({
                    freq: 92,
                    endFreq: 44,
                    type: "sine",
                    startTime: now,
                    attack: 0.005,
                    duration: 0.14,
                    gain: stepInBar === 10 ? 0.055 : 0.09,
                    filterFreq: 220,
                    reverbAmt: 0,
                    dest: "music",
                });
            }

            if (stepInBar === 4 || stepInBar === 12) {
                scheduleShaker(now, 0.015);
            } else if (energy >= 2 && (stepInBar === 6 || stepInBar === 14)) {
                scheduleShaker(now, 0.009);
            }
        }

        // 4. Glassy pluck arpeggio into echo + reverb
        if (ARP_STEPS.has(stepInBar)) {
            const shouldPlay = energy > 0 || stepInBar === 0 || stepInBar === 6 || stepInBar === 12;
            if (shouldPlay && !ducked) {
                const arpIdx =
                    ARP_PATTERN[(stepIndex + barIdx) % ARP_PATTERN.length] % chord.arp.length;
                const noteHz = chord.arp[arpIdx];
                scheduleVoice({
                    freq: noteHz,
                    type: energy >= 2 ? "triangle" : "sine",
                    startTime: now,
                    attack: 0.008,
                    duration: 0.44,
                    gain: energy >= 2 ? 0.036 : 0.028,
                    filterFreq: energy >= 2 ? 3200 : 2100,
                    reverbAmt: 0.4,
                    delayAmt: 0.35,
                    dest: "music",
                });
            }
        }

        stepIndex = (stepIndex + 1) % (CHORDS.length * 16);
    };

    const startAmbient = () => {
        const audio = ensureGraph();
        if (!audio || seqTimer || disposed) return;

        stepIndex = 0;
        syncMusicMix();
        triggerSequencerStep();
        seqTimer = setInterval(triggerSequencerStep, STEP_MS);
    };

    const updateAmbientForSlide = (index = 0, isFinale = false) => {
        if (isFinale) {
            energy = 1;
        } else if (index >= 4) {
            energy = 2;
        } else if (index >= 1) {
            energy = 1;
        } else {
            energy = 0;
        }
        syncMusicMix();
    };

    const stopAmbient = () => {
        if (seqTimer) {
            clearInterval(seqTimer);
            seqTimer = null;
        }
        if (ctx && musicBus) {
            musicBus.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.14);
        }
    };

    const playUnseal = () => {
        const audio = ensureGraph();
        if (!audio || muted || audio.state !== "running") return;
        const base = audio.currentTime;

        scheduleVoice({
            freq: 87.31, // F2
            type: "sine",
            startTime: base,
            attack: 0.06,
            duration: 1.2,
            gain: 0.11,
            filterFreq: 380,
            reverbAmt: 0.25,
        });

        const notes = [349.23, 440.0, 523.25, 659.25, 783.99]; // Fmaj9 bloom
        notes.forEach((hz, idx) => {
            scheduleVoice({
                freq: hz,
                type: idx % 2 === 0 ? "sine" : "triangle",
                startTime: base + idx * 0.075,
                attack: 0.015,
                duration: 0.78 - idx * 0.05,
                gain: 0.065,
                filterFreq: 1400 + idx * 450,
                reverbAmt: 0.48,
                delayAmt: 0.25,
            });
        });
    };

    const playSlideTransition = (index = 0, total = 7) => {
        const audio = ensureGraph();
        if (!audio || muted || audio.state !== "running") return;
        const now = audio.currentTime;
        const clamped = Math.max(0, Math.min(MELODY_HZ.length - 1, index));
        const rootHz = MELODY_HZ[clamped];

        scheduleVoice({
            freq: rootHz,
            type: "sine",
            startTime: now,
            attack: 0.01,
            duration: 0.36,
            gain: 0.055,
            filterFreq: 2400,
            reverbAmt: 0.42,
            delayAmt: 0.22,
        });

        if (index >= Math.max(1, total - 1)) {
            scheduleVoice({
                freq: rootHz * 1.5,
                type: "triangle",
                startTime: now + 0.055,
                attack: 0.015,
                duration: 0.65,
                gain: 0.042,
                filterFreq: 2900,
                reverbAmt: 0.55,
                delayAmt: 0.3,
            });
        }
    };

    const playTick = () => {
        const audio = ensureGraph();
        if (!audio || muted || audio.state !== "running") return;
        const nowMs = performance.now();
        if (nowMs - lastTickAt < 60) return;
        lastTickAt = nowMs;

        scheduleVoice({
            freq: 1480,
            endFreq: 780,
            type: "sine",
            startTime: audio.currentTime,
            attack: 0.002,
            duration: 0.022,
            gain: 0.022,
            filterFreq: 2800,
            reverbAmt: 0.1,
        });
    };

    const playTierReveal = (level = 3) => {
        const audio = ensureGraph();
        if (!audio || muted || audio.state !== "running") return;
        const now = audio.currentTime;

        const chord = [174.61, 261.63, 440.0, 659.25]; // Fmaj9
        if (level >= 4) chord.push(783.99);
        if (level >= 5) chord.push(1046.5);

        chord.forEach((hz, idx) => {
            scheduleVoice({
                freq: hz,
                type: idx === 0 ? "sine" : idx < 3 ? "triangle" : "sine",
                startTime: now + idx * 0.045,
                attack: 0.03,
                duration: 1.35,
                gain: idx === 0 ? 0.095 : 0.05,
                filterFreq: 1900 + level * 280,
                reverbAmt: 0.55,
                delayAmt: 0.2,
            });
        });
    };

    const playMilestonePop = (index = 0) => {
        const audio = ensureGraph();
        if (!audio || muted || audio.state !== "running") return;
        const hz = MELODY_HZ[Math.min(MELODY_HZ.length - 1, 2 + (index % 5))];
        scheduleVoice({
            freq: hz * 1.5,
            type: "sine",
            startTime: audio.currentTime,
            attack: 0.008,
            duration: 0.25,
            gain: 0.038,
            filterFreq: 3200,
            reverbAmt: 0.45,
            delayAmt: 0.2,
        });
    };

    const dispose = () => {
        if (disposed) return;
        disposed = true;
        stopAmbient();
        if (ctx) {
            const currentCtx = ctx;
            ctx = null;
            masterGain = null;
            compressor = null;
            musicBus = null;
            musicFilter = null;
            reverbSend = null;
            delaySend = null;
            noiseBuffer = null;
            setTimeout(() => {
                try {
                    currentCtx.close();
                } catch {
                    // ignore
                }
            }, 300);
        }
    };

    return {
        unlock,
        setMuted,
        isMuted,
        setDucking,
        playUnseal,
        playSlideTransition,
        playTick,
        playTierReveal,
        playMilestonePop,
        startAmbient,
        updateAmbientForSlide,
        stopAmbient,
        dispose,
    };
}
