(() => {
    const repoDataURL = new URL("../assets/data/repo-data.json", document.currentScript?.src || location.href);
    let settingsBuildPromise;
    const cookieName = "site_settings";
    const savedCookie = document.cookie.split(";").map(value => value.trim())
        .find(value => value.startsWith(`${cookieName}=`));
    const savedBits = savedCookie ? decodeURIComponent(savedCookie.slice(cookieName.length + 1)) : "";
    const hasSavedSettings = /^[01]{3,7}$/.test(savedBits);
    const isMobile = hasSavedSettings
        ? savedBits[0] === "0" && savedBits[2] === "0"
        : window.matchMedia("(max-width: 700px)").matches;
    const defaults = { blur: !isMobile, saturn: !isMobile, lite: false, clickSounds: true, customFont: true, scrollAnimations: !isMobile };

    function readSettings() {
        const bits = savedBits;
        if (!/^[01]{3,7}$/.test(bits)) return { ...defaults };
        return {
            blur: bits[0] === "1",
            saturn: bits[2] === "1",
            lite: bits.length >= 4 && bits[3] === "1",
            clickSounds: bits.length >= 5 ? bits[4] === "1" : defaults.clickSounds,
            customFont: bits.length >= 6 ? bits[5] === "1" : defaults.customFont,
            scrollAnimations: bits.length >= 7 ? bits[6] === "1" : defaults.scrollAnimations
        };
    }

    let settings = readSettings();
    const root = document.documentElement;
    let overlay;
    let previousFocus;
    let closeTimer;
    let saturnScriptLoaded = false;
    let scrollObserver;
    let scrollAnimationsActive = false;
    let originalHoverRules = [];
    let hoverRulesDisabled = false;
    const reducedMotionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const scrollRevealSelector = [
        "body.error-404-page > main",
        "body > section",
        "main > section",
        ".project-card",
        ".additional-card",
        ".feature-card",
        ".theme-showcase",
        ".eeg-app",
        ".future",
        ".doc-intro-card",
        ".root-checker-section",
        ".tmm-section",
        ".lamina-section",
        ".footer-group"
    ].join(",");

    function splitSelectors(selectorText) {
        const selectors = [];
        let start = 0;
        let depth = 0;
        let quote = "";
        for (let index = 0; index < selectorText.length; index++) {
            const character = selectorText[index];
            if (quote) {
                if (character === quote && selectorText[index - 1] !== "\\") quote = "";
            } else if (character === "'" || character === '"') {
                quote = character;
            } else if (character === "(" || character === "[") {
                depth++;
            } else if (character === ")" || character === "]") {
                depth--;
            } else if (character === "," && depth === 0) {
                selectors.push(selectorText.slice(start, index).trim());
                start = index + 1;
            }
        }
        selectors.push(selectorText.slice(start).trim());
        return selectors;
    }

    function disableHoverSelector(selector) {
        // Keep each rule syntactically intact, but make its hover selector
        // impossible to match while Lite Mode is active. This also handles
        // selectors nested in :is(), :where(), and pseudo-element rules.
        return selector.replace(/:hover\b/g, ":not(*)");
    }

    function setLiteHoverRules(enabled) {
        const shouldDisable = !enabled;
        if (hoverRulesDisabled === shouldDisable) return;

        if (enabled) {
            for (const savedRule of originalHoverRules) {
                try {
                    let rules = savedRule.sheet.cssRules;
                    let rule;
                    for (let depth = 0; depth < savedRule.path.length; depth++) {
                        const index = savedRule.path[depth];
                        rule = rules[index];
                        if (depth < savedRule.path.length - 1) rules = rule.cssRules;
                    }
                    if (rule?.type === CSSRule.STYLE_RULE) rule.selectorText = savedRule.selector;
                } catch (_) { /* Ignore stylesheets that have become unavailable. */ }
            }
            originalHoverRules = [];
            hoverRulesDisabled = false;
            return;
        }

        const savedPaths = new WeakMap();
        function visitRules(rules) {
            const path = [];
            function visit(ruleList) {
                for (let index = 0; index < ruleList.length; index++) {
                    const rule = ruleList[index];
                    path.push(index);
                    if (rule.type === CSSRule.STYLE_RULE && typeof rule.selectorText === "string" && rule.selectorText.includes(":hover")) {
                        try {
                            const original = rule.selectorText;
                            rule.selectorText = splitSelectors(original).map(disableHoverSelector).join(", ");
                            if (rule.selectorText !== original && !savedPaths.has(rule)) {
                                originalHoverRules.push({ sheet: currentSheet, path: [...path], selector: original });
                                savedPaths.set(rule, true);
                            }
                        } catch (_) { /* Some browser-owned stylesheet rules are read-only. */ }
                    } else if (rule.cssRules) {
                        try { visit(rule.cssRules); } catch (_) { /* Ignore inaccessible nested rules. */ }
                    }
                    path.pop();
                }
            }
            visit(rules);
        }

        let currentSheet;
        for (const sheet of document.styleSheets) {
            try {
                currentSheet = sheet;
                visitRules(sheet.cssRules);
            } catch (_) { /* Ignore cross-origin stylesheets. */ }
        }
        hoverRulesDisabled = true;
    }

    function loadSaturnScript() {
        if (saturnScriptLoaded || !document.querySelector(".saturn-frame")) return;
        saturnScriptLoaded = true;
        const script = document.createElement("script");
        script.src = "/js/saturn.js?simulation=13";
        document.body.append(script);
    }

    function syncModalControls() {
        if (!overlay) return;
        for (const input of overlay.querySelectorAll("input[data-setting]")) {
            const setting = input.dataset.setting;
            input.checked = Boolean(settings[setting]);
            input.disabled = settings.lite && setting !== "lite";
            input.closest(".site-setting-row")?.classList.toggle("is-disabled", input.disabled);
            input.closest(".site-setting-row")?.setAttribute("aria-disabled", String(input.disabled));
        }
    }

    function syncScrollAnimations(enabled) {
        if (!enabled && !scrollAnimationsActive) return;

        scrollObserver?.disconnect();
        scrollObserver = null;
        const targets = document.querySelectorAll(scrollRevealSelector);
        if (!enabled || !("IntersectionObserver" in window)) {
            root.classList.remove("scroll-animations-enabled");
            targets.forEach(target => target.classList.remove("scroll-reveal", "is-visible"));
            scrollAnimationsActive = false;
            return;
        }

        root.classList.add("scroll-animations-enabled");
        scrollAnimationsActive = true;
        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            }
        }, { threshold: 0.01 });
        scrollObserver = observer;

        targets.forEach(target => {
            target.classList.add("scroll-reveal");
            if (target.getBoundingClientRect().top < window.innerHeight * 0.92) {
                target.classList.add("is-visible");
            } else {
                scrollObserver.observe(target);
            }
        });
    }

    const applySettings = () => {
        root.classList.toggle("lite-mode", settings.lite);
        setLiteHoverRules(!settings.lite);
        root.classList.toggle("effects-blur", settings.blur && !settings.lite);
        root.classList.toggle("system-fonts", settings.lite || !settings.customFont);
        root.classList.toggle("click-sounds-enabled", settings.clickSounds && !settings.lite);
        const scrollAnimations = settings.scrollAnimations && !settings.lite &&
            !reducedMotionPreference.matches;
        syncScrollAnimations(scrollAnimations);
        const effectiveSettings = {
            ...settings,
            blur: settings.blur && !settings.lite,
            saturn: settings.saturn && !settings.lite,
            clickSounds: settings.clickSounds && !settings.lite,
            customFont: settings.customFont && !settings.lite,
            scrollAnimations
        };
        window.siteSettings = effectiveSettings;
        document.dispatchEvent(new CustomEvent("site-settings-change", { detail: effectiveSettings }));
        syncModalControls();
        if (!settings.lite) loadSaturnScript();
    };
    reducedMotionPreference.addEventListener?.("change", applySettings);

    function saveSettings() {
        const bits = `${+settings.blur}0${+settings.saturn}${+settings.lite}${+settings.clickSounds}${+settings.customFont}${+settings.scrollAnimations}`;
        const secure = location.protocol === "https:" ? "; Secure" : "";
        document.cookie = `${cookieName}=${bits}; Max-Age=31536000; Path=/; SameSite=Lax${secure}`;
        applySettings();
    }

    applySettings();
    if (!/^[01]{7}$/.test(savedBits)) {
        const initialBits = `${+settings.blur}0${+settings.saturn}${+settings.lite}${+settings.clickSounds}${+settings.customFont}${+settings.scrollAnimations}`;
        const secure = location.protocol === "https:" ? "; Secure" : "";
        document.cookie = `${cookieName}=${initialBits}; Max-Age=31536000; Path=/; SameSite=Lax${secure}`;
    }

    function settingBadges(desktopImpact, mobileImpact) {
        const icons = {
            desktop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"></rect><path d="M8 21h8M12 17v4"></path></svg>',
            mobile: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="1" width="17" height="22" rx="3"></rect><path d="M10 19.5h4"></path></svg>'
        };
        const descriptions = {
            green: "No / Very Minimal Impact",
            yellow: "Low Impact",
            orange: "Medium Impact",
            red: "Very High Impact on Wrong Devices"
        };
        const badge = (device, impact) =>
            `<i class="site-setting-badge impact-${impact}" title="${device === "desktop" ? "PC" : "Mobile"}: ${descriptions[impact]}">${icons[device]}</i>`;
        return `<span class="site-setting-badges">${badge("desktop", desktopImpact)}${badge("mobile", mobileImpact)}</span>`;
    }

    function loadSettingsBuild() {
        if (!settingsBuildPromise) {
            settingsBuildPromise = fetch(repoDataURL, { cache: "no-cache" }).then(response => {
                if (!response.ok) throw new Error(`repo-data.json request failed with status ${response.status}`);
                return response.json();
            }).then(data => {
                const build = data?.siteSettings?.build;
                if (typeof build !== "string" || !build.trim()) {
                    throw new Error("repo-data.json is missing siteSettings.build");
                }
                return build.trim();
            });
        }
        return settingsBuildPromise;
    }

    function buildModal() {
        if (overlay) return overlay;
        overlay = document.createElement("div");
        overlay.className = "download-overlay site-settings-overlay";
        overlay.hidden = true;
        overlay.innerHTML = `
            <section class="download-dialog site-settings-dialog" role="dialog" aria-modal="true" aria-labelledby="site-settings-title">
                <div class="dialog-header">
                    <h2 id="site-settings-title">Settings <span class="site-settings-build">Loading version...</span></h2>
                    <button class="dialog-close" type="button" aria-label="Close settings">✕</button>
                </div>
                <div class="dialog-body site-settings-body">
                    <p class="site-settings-description">Toggle Heavy Visual Effects from here if you are Experiencing Lag. Lite Mode is a LAST RESORT for Maximum Performance. </p>
                    <div class="site-settings-legend" aria-label="Setting impact legend">
                        <p class="site-settings-device-legend">
                            Symbol :
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="13" rx="2"></rect><path d="M8 21h8M12 17v4"></path></svg>
                            : PC &nbsp;|&nbsp;
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="1" width="17" height="22" rx="3"></rect><path d="M10 19.5h4"></path></svg>
                            : Mobile
                        </p>
                        <p class="site-settings-impact-legend">
                            <span><i class="site-settings-impact-swatch impact-green"></i> Green: No / Very Minimal Impact</span>
                            <span><i class="site-settings-impact-swatch impact-yellow"></i> Yellow: Low Impact</span>
                            <span><i class="site-settings-impact-swatch impact-orange"></i> Orange: Medium Impact</span>
                            <span><i class="site-settings-impact-swatch impact-red"></i> Red: Very High Impact on Wrong Devices</span>
                        </p>
                    </div>
                    <label class="site-setting-row"><span class="site-setting-label">Gaussian Blur${settingBadges("green", "red")}</span><input type="checkbox" data-setting="blur"></label>
                    <label class="site-setting-row"><span class="site-setting-label">Homepage Saturn Animation${settingBadges("green", "orange")}</span><input type="checkbox" data-setting="saturn"></label>
                    <label class="site-setting-row"><span class="site-setting-label">Scroll &amp; Entrance Animations${settingBadges("green", "yellow")}</span><input type="checkbox" data-setting="scrollAnimations"></label>
                    <label class="site-setting-row"><span class="site-setting-label">Click Sounds${settingBadges("green", "green")}</span><input type="checkbox" data-setting="clickSounds"></label>
                    <label class="site-setting-row"><span class="site-setting-label">Custom Font${settingBadges("green", "green")}</span><input type="checkbox" data-setting="customFont"></label>
                    <label class="site-setting-row"><span class="site-setting-label site-setting-label--lite">Lite Mode <small class="site-setting-warning">NOT RECOMMENDED</small></span><input type="checkbox" data-setting="lite"></label>
                </div>
            </section>`;
        document.body.append(overlay);
        overlay.addEventListener("click", event => {
            if (event.target === overlay || event.target.closest(".dialog-close")) closeModal();
        });
        overlay.addEventListener("change", event => {
            const input = event.target.closest("input[data-setting]");
            if (!input) return;
            settings[input.dataset.setting] = input.checked;
            saveSettings();
        });
        return overlay;
    }

    async function openModal(button) {
        const modal = buildModal();
        let build;
        try {
            build = await loadSettingsBuild();
        } catch (error) {
            console.error("Failed to load the settings build from repo-data.json.", error);
            build = "Version unavailable";
        }
        modal.querySelector(".site-settings-build").textContent = build;
        window.clearTimeout(closeTimer);
        previousFocus = button;
        button.setAttribute("aria-expanded", "true");
        syncModalControls();
        modal.hidden = false;
        requestAnimationFrame(() => modal.classList.add("show"));
        modal.querySelector(`input[data-setting='${settings.lite ? "lite" : "blur"}']`).focus();
    }

    function closeModal() {
        if (!overlay || overlay.hidden) return;
        overlay.classList.remove("show");
        closeTimer = window.setTimeout(() => { overlay.hidden = true; }, 240);
        previousFocus?.setAttribute("aria-expanded", "false");
        previousFocus?.focus();
    }

    document.addEventListener("click", event => {
        const button = event.target.closest("#device-settings-button");
        if (button) openModal(button);
    });
    const buttonFeedbackTimers = new WeakMap();
    document.addEventListener("click", event => {
        const button = event.target.closest(
            "button,summary,[role='button'],input[type='button'],input[type='submit']," +
            ".primary-btn,.secondary-btn,.site-button,.details-btn,.github-btn,.module-link"
        );
        if (!button || button.matches(":disabled,[aria-disabled='true']")) return;
        window.clearTimeout(buttonFeedbackTimers.get(button));
        button.classList.remove("button-click-feedback");
        void button.offsetWidth;
        button.classList.add("button-click-feedback");
        buttonFeedbackTimers.set(button, window.setTimeout(() => {
            button.classList.remove("button-click-feedback");
            buttonFeedbackTimers.delete(button);
        }, 320));
    });
    document.addEventListener("keydown", event => {
        if (!overlay || overlay.hidden) return;
        if (event.key === "Escape") {
            closeModal();
            return;
        }
        if (event.key !== "Tab") return;
        const focusable = [...overlay.querySelectorAll("button, input")].filter(element => !element.disabled);
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    });

    if (!document.getElementById("header") && window.matchMedia("(hover: hover)").matches) {
        let frame = 0;
        let hoveredCard = null;
        let pointerX = 0;
        let pointerY = 0;
        let hasPointerPosition = false;
        function updateCardShadow() {
            frame = 0;
            if (settings.lite || !hoveredCard?.isConnected) return;
            const bounds = hoveredCard.getBoundingClientRect();
            hoveredCard.style.setProperty("--cursor-shadow-x", `${Math.max(-12, Math.min(12, pointerX - bounds.left - bounds.width / 2))}px`);
            hoveredCard.style.setProperty("--cursor-shadow-y", `${Math.max(-12, Math.min(12, pointerY - bounds.top - bounds.height / 2))}px`);
        }
        function scheduleCardShadow() {
            if (!frame) frame = requestAnimationFrame(updateCardShadow);
        }
        document.addEventListener("site-settings-change", event => {
            if (event.detail?.lite) {
                if (frame) cancelAnimationFrame(frame);
                frame = 0;
                hoveredCard?.style.removeProperty("--cursor-shadow-x");
                hoveredCard?.style.removeProperty("--cursor-shadow-y");
                hoveredCard = null;
            } else if (hasPointerPosition) {
                hoveredCard = document.elementFromPoint(pointerX, pointerY)?.closest(".project-card") || null;
                if (hoveredCard) scheduleCardShadow();
            }
        });
        document.addEventListener("pointermove", event => {
            if (settings.lite) return;
            const card = event.target.closest(".project-card");
            if (!card) return;
            hoveredCard = card;
            pointerX = event.clientX;
            pointerY = event.clientY;
            hasPointerPosition = true;
            scheduleCardShadow();
        }, { passive: true });
    }
})();
