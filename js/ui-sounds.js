// Lightweight sound support for standalone pages that do not load main.js.
(() => {
    const fallback = {
        click: { frequency: 620, endFrequency: 470, duration: 0.05, gain: 0.03, wave: "triangle", overtone: 1.7, overtoneGain: 0.32 },
        menuOpen: { frequency: 330, endFrequency: 740, duration: 0.14, gain: 0.04, wave: "sine", overtone: 1.51, overtoneGain: 0.28 },
        menuClose: { frequency: 740, endFrequency: 310, duration: 0.12, gain: 0.035, wave: "sine", overtone: 0.67, overtoneGain: 0.24 },
        dialogOpen: { frequency: 280, endFrequency: 590, duration: 0.15, gain: 0.04, wave: "sine", overtone: 1.33, overtoneGain: 0.25 },
        dialogClose: { frequency: 590, endFrequency: 280, duration: 0.12, gain: 0.032, wave: "sine", overtone: 0.75, overtoneGain: 0.2 }
    };
    let profile = fallback;
    let context;

    fetch("/assets/data/ui-sounds.json")
        .then(response => response.ok ? response.json() : null)
        .then(data => { if (data && typeof data === "object") profile = data; })
        .catch(() => {});

    document.addEventListener("site-settings-change", event => {
        if (event.detail?.lite) context?.suspend();
    });

    function play(name) {
        if (!document.documentElement.classList.contains("click-sounds-enabled")) return;
        const sound = profile[name];
        if (!sound) return;
        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) return;
            context ||= new AudioContextClass();
            if (context.state === "suspended") context.resume();
            const start = context.currentTime;
            const duration = Math.max(0.02, Math.min(0.16, Number(sound.duration) || 0.05));
            const tones = [{ frequency: sound.frequency, endFrequency: sound.endFrequency, gain: sound.gain }];
            if (sound.overtone) tones.push({ frequency: sound.frequency * sound.overtone, endFrequency: sound.endFrequency * sound.overtone, gain: sound.gain * (sound.overtoneGain || 0.25) });
            tones.forEach(tone => {
                const oscillator = context.createOscillator();
                const gain = context.createGain();
                oscillator.type = sound.wave || "sine";
                oscillator.frequency.setValueAtTime(Number(tone.frequency) || 480, start);
                oscillator.frequency.exponentialRampToValueAtTime(Math.max(80, Number(tone.endFrequency) || 360), start + duration);
                gain.gain.setValueAtTime(Math.max(0.001, Math.min(0.06, Number(tone.gain) || 0.03)), start);
                gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
                oscillator.connect(gain);
                gain.connect(context.destination);
                oscillator.start(start);
                oscillator.stop(start + duration);
            });
        } catch (_) { /* Audio is optional; page controls still work silently. */ }
    }

    document.addEventListener("pointerdown", event => {
        const control = event.target.closest("button,a,[role='button'],summary,input[type='button'],input[type='submit']");
        if (control && !control.matches(":disabled,[aria-disabled='true']")) play("click");
    }, { capture: true });
    if (window.matchMedia("(any-hover: hover) and (any-pointer: fine)").matches) {
        let frame = 0;
        let target = null;
        let pointerX = 0;
        let pointerY = 0;
        let hasPointerPosition = false;
        const clearShadow = () => {
            if (frame) cancelAnimationFrame(frame);
            frame = 0;
            target = null;
            document.querySelectorAll('[style*="--cursor-shadow-x"]').forEach(element => {
                element.style.removeProperty("--cursor-shadow-x");
                element.style.removeProperty("--cursor-shadow-y");
            });
        };
        const updateShadow = () => {
            frame = 0;
            if (document.documentElement.classList.contains("lite-mode") || !target?.isConnected) return;
            const bounds = target.getBoundingClientRect();
            target.style.setProperty("--cursor-shadow-x", `${Math.max(-12, Math.min(12, pointerX - bounds.left - bounds.width / 2))}px`);
            target.style.setProperty("--cursor-shadow-y", `${Math.max(-12, Math.min(12, pointerY - bounds.top - bounds.height / 2))}px`);
        };
        const scheduleShadow = () => {
            if (!frame) frame = requestAnimationFrame(updateShadow);
        };
        document.addEventListener("site-settings-change", event => {
            if (event.detail?.lite) {
                clearShadow();
            } else if (hasPointerPosition) {
                target = document.elementFromPoint(pointerX, pointerY)?.closest("button,a,[role='button'],summary,input[type='button'],input[type='submit']") || null;
                if (target) scheduleShadow();
            }
        });
        document.addEventListener("pointermove", event => {
            if (document.documentElement.classList.contains("lite-mode")) return;
            target = event.target.closest("button,a,[role='button'],summary,input[type='button'],input[type='submit']");
            if (!target) return;

            pointerX = event.clientX;
            pointerY = event.clientY;
            hasPointerPosition = true;
            scheduleShadow();
        }, { passive: true });
    }
    document.addEventListener("click", event => {
        if (event.detail !== 0) return;
        const control = event.target.closest("button,a,[role='button'],summary,input[type='button'],input[type='submit']");
        if (control && !control.matches(":disabled,[aria-disabled='true']")) play("click");
    }, { capture: true });
})();
