const questAudio = (() => {
    "use strict";

    const Audio = window.AudioContext || window.webkitAudioContext;
    const preference = "qa-quest.sound.v1";
    let enabled = true;
    try {
        enabled = localStorage.getItem(preference) !== "off";
    } catch {
        // Sound still works when storage is unavailable.
    }

    // Each note specifies its offset, length, and start and end frequencies.
    const effects = {
        start: ["triangle", [[0, .09, 392, 440], [.085, .11, 523.25, 523.25]]],
        jump: ["triangle", [[0, .075, 335, 501], [.065, .072, 522, 458]]],
        pickup: ["square", [[0, .048, 659.25, 659.25], [.054, .095, 987.77, 987.77]]],
        file: ["triangle", [[0, .07, 440, 440], [.07, .07, 659.25, 659.25], [.14, .14, 783.99, 783.99]]],
        checkpoint: ["triangle", [[0, .08, 329.63, 329.63], [.09, .08, 493.88, 493.88], [.18, .14, 659.25, 659.25]]],
        bug: ["square", [[0, .075, 196, 132], [.08, .105, 141, 88]]],
        stomp: ["square", [[0, .055, 225, 118], [.056, .085, 340, 610]]],
        spring: ["triangle", [[0, .096, 185, 570], [.096, .11, 570, 840]]],
        bridge: ["square", [[0, .055, 176, 106], [.062, .075, 148, 79]]],
        fall: ["triangle", [[0, .093, 392, 275], [.095, .104, 275, 164.81], [.20, .12, 146.83, 98]]],
        finish: ["triangle", [
            [0, .10, 392, 392], [.10, .12, 493.88, 493.88], [.23, .09, 440, 440],
            [.33, .10, 587.33, 587.33], [.44, .27, 659.25, 659.25], [.44, .26, 392, 392],
        ]],
    };

    let context;
    let output;
    let resuming;
    let revision = 0;

    function unlock() {
        if (!Audio || !enabled) return;
        try {
            if (!context) {
                context = new Audio();
                output = context.createGain();
                output.gain.value = .22;
                output.connect(context.destination);
            }
            if (context.state !== "running" && !resuming) {
                resuming = context.resume().catch(() => {}).finally(() => { resuming = null; });
            }
        } catch {
            // Browser audio permissions must not interrupt the game.
        }
    }

    function emit(effect) {
        const [shape, notes] = effect;
        const volume = shape === "square" ? .24 : .48;
        const now = context.currentTime + .006;
        for (const [offset, duration, from, to] of notes) {
            const start = now + offset;
            const end = start + duration;
            const oscillator = context.createOscillator();
            const envelope = context.createGain();
            oscillator.type = shape;
            oscillator.frequency.setValueAtTime(from, start);
            if (to !== from) oscillator.frequency.exponentialRampToValueAtTime(to, end);
            envelope.gain.setValueAtTime(.001, start);
            envelope.gain.linearRampToValueAtTime(volume, start + .009);
            envelope.gain.exponentialRampToValueAtTime(.001, end);
            oscillator.connect(envelope);
            envelope.connect(output);
            oscillator.onended = () => {
                oscillator.disconnect();
                envelope.disconnect();
            };
            oscillator.start(start);
            oscillator.stop(end + .012);
        }
    }

    function play(event) {
        const effect = effects[event];
        if (!effect || !enabled || !context || !output) return;
        if (context.state === "running") {
            emit(effect);
        } else if (resuming) {
            const startedAt = revision;
            resuming.then(() => {
                if (enabled && startedAt === revision && context.state === "running") emit(effect);
            });
        }
    }

    function toggle() {
        enabled = !enabled;
        revision += 1;
        try {
            localStorage.setItem(preference, enabled ? "on" : "off");
        } catch {
            // Keep the new preference for this visit.
        }
        if (output) output.gain.setTargetAtTime(enabled ? .22 : 0, context.currentTime, .018);
        if (enabled) {
            unlock();
            play("start");
        }
    }

    return { available: Boolean(Audio), isEnabled: () => enabled, unlock, play, toggle };
})();
