// ======================================
// Chill-Astro Software
// main.js
// ======================================

const componentsBaseURL = new URL("../components/", document.currentScript?.src || location.href);

// ======================================
// Repository Data
// ======================================

let repoData = {};

function getVersionTag(project) {
    const tag = repoData[project]?.tag;
    return typeof tag === "string" && tag.trim() && tag.trim().toLowerCase() !== "none"
        ? tag.trim()
        : "";
}

const modalInfo = {

    lamina: {

        title: "Lamina ✦",

        info:
            "Before installing the MSIX version, import the included certificate (.cer) to Trusted Root Certification Authourities. If you are unsure, use the Setup Executable instead, or use Trust My Msix! to bypass the Untrusted Publisher Error.",

        command: "",

        names: {

            certificate: "Certificate (.cer)",
            msix_bundle: ".MSIXBUNDLE (x64 & ARM64)",            
            setup: "Setup.exe",
            uptodown: "Download from Uptodown"

        }

    },

    rootChecker: {

        title: "Root Checker",

        info:
            "The Official Build Supports Update Checks, whereas the Offline Version lacks this feature, and is deprieved of Internet Access. If you are unsure, trust IzzyOnDroid.",

        command: "",

        names: {

            apk_official: ".APK (Official)",
            apk_offline: ".APK (Offline)",
            orion: "Download from Orion Store (Both)",
            appteka: "Download from Appteka (Official)",
            obtanium: "Download from Obtanium (Both)",
            izzy: "Download from IzzyOnDroid (Offline)",                  
            uptodown: "Download from Uptodown (Official)"

        }

    },

    trustMyMsix: {

        title: "Trust My Msix!",

        info:
            "Install Python alongside the required packages from pip, before running the Python Script. Alternatively, use the Executable or Setup.exe for a more user-friendly experience.",

        command:
            "pip install colorama requests",

        names: {

            python: "Python Script",
            executable: "Executable (.exe)",
            setup: "Setup.exe"

        }

    },

    fossVolumeBooster: {

        title: "Volume Booster",

        info:
            "Officially Available on Firefox Add-ons, and Microsoft Edge Add-ons. For Chromium Browsers, import the \"src/\" folder after enabling Developer Mode.",

        command: "git clone https://github.com/Chill-Astro/FOSS-Volume-Booster.git",

        names: {

            firefox: "Firefox Add-ons ( MOBILE & DESKTOP )",
            edge: "Microsoft Edge Add-ons ( DESKTOP )"

        }

    }
};

async function loadRepoData() {

    const paths = [
        "../assets/data/repo-data.json"
    ];

    for (const path of paths) {

        try {

            const response = await fetch(path);

            if (!response.ok)
                continue;

            repoData = await response.json();
            updateVersions();
            return;

        }

        catch (error) {

            console.error(`Failed to load ${path}`, error);

        }

    }

    console.error("Failed to load repo-data.json");

}

async function ensureDownloadModal() {
    if (document.getElementById("downloadOverlay")) {
        initCommandCopyButtons(document);
        return;
    }

    try {
        const response = await fetch('/components/download.html?copy=1');
        if (!response.ok) throw new Error('Failed to fetch download modal');
        const modalHTML = await response.text();
        document.body.insertAdjacentHTML("beforeend", modalHTML);
        attachDownloadModalEvents();
        initCommandCopyButtons(document);
    } catch (error) {
        console.error("Failed to load download modal:", error);
    }
}

function attachDownloadModalEvents() {

    const closeButton = document.getElementById("downloadClose");
    const overlay = document.getElementById("downloadOverlay");

    if (!closeButton || !overlay)
        return;

    if (closeButton.dataset.bound === "true")
        return;

    closeButton.addEventListener("click", closeDownload);
    overlay.addEventListener("click", function(e) {

        if (e.target === this)
            closeDownload();

    });

    closeButton.dataset.bound = "true";
    overlay.dataset.bound = "true";

}

function handleProjectDownloadClick(event) {

    const button = event.target.closest(".project-download, [data-project-download]");

    if (!button)
        return;

    const projects = {
        "lamina-download": "lamina",
        "root-download": "rootChecker",
        "fvb-download": "fossVolumeBooster",
        "tmm-download": "trustMyMsix"
    };

    const project = button.dataset.projectDownload || button.dataset.project || projects[button.id];

    if (!project)
        return;

    event.preventDefault();
    event.stopPropagation();
    openDownload(project);

}

function bindDownloadButtons() {

    document.removeEventListener("click", handleProjectDownloadClick);
    document.addEventListener("click", handleProjectDownloadClick);

}

async function openDownload(project) {

    await ensureDownloadModal();

    if (!repoData || Object.keys(repoData).length === 0)
        await loadRepoData();

    const overlay = document.getElementById("downloadOverlay");
    const ui = modalInfo[project];

    if (!overlay || !ui)
        return;

    const projectData = repoData[project];
    const downloads = projectData?.downloads || ui.downloads || {};

    document.getElementById("downloadTitle").textContent =
        ui.title;

    const versionElement = document.getElementById("downloadVersion");
    const versionTag = getVersionTag(project);
    const versionText = versionTag ? `Version ${versionTag}` : (ui.version || "");
    versionElement.textContent = versionText;
    versionElement.style.display = versionText ? "block" : "none";

    document.getElementById("downloadInfo").textContent =
        ui.info;

    const command =
        document.getElementById("downloadCommand");
    const commandWrapper = command.closest(".command-copy-wrapper");

    if (ui.command) {

        const commandCode = command.querySelector("code");
        if (commandCode) {
            commandCode.textContent = ui.command;
        } else {
            command.textContent = ui.command;
            initCommandCopyButtons(command.parentElement);
        }
        commandWrapper.hidden = false;
        command.style.display = "block";

    }

    else {

        commandWrapper.hidden = true;
        command.style.display = "none";

    }

    const container =
        document.getElementById("downloadLinks");

    container.innerHTML = "";

    Object.entries(downloads).forEach(([key, url]) => {

        const link = document.createElement("a");

        link.href = url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";

        link.textContent = ui.names[key] ?? key;

        container.appendChild(link);

    });

    const wasOpen = overlay.classList.contains("show");
    overlay.classList.add("show");
    if (!wasOpen) playUiSound("dialogOpen");

}

function closeDownload(){

    const overlay = document.getElementById("downloadOverlay");

    if (overlay && overlay.classList.contains("show")) {
        overlay.classList.remove("show");
        playUiSound("dialogClose");
    }

}

document.addEventListener("keydown", e => {

    if (e.key === "Escape")
        closeDownload();

});

function initCommandCopyButtons(root = document) {
    const commandBlocks = root.querySelectorAll("pre:not(.lamina-line-numbered), pre.download-command");

    commandBlocks.forEach(pre => {
        let wrapper = pre.parentElement?.classList.contains("command-copy-wrapper")
            ? pre.parentElement
            : null;
        if (pre.dataset.copyButtonAdded === "true" &&
            wrapper?.querySelector(":scope > .command-copy-button")) return;
        pre.dataset.copyButtonAdded = "true";
        pre.classList.add("copyable-command");

        if (!wrapper) {
            const margin = getComputedStyle(pre).margin;
            wrapper = document.createElement("div");
            wrapper.className = "command-copy-wrapper";
            if (pre.classList.contains("download-command")) {
                wrapper.classList.add("command-copy-wrapper--modal");
            }
            wrapper.style.margin = margin;
            pre.parentNode.insertBefore(wrapper, pre);
            pre.style.margin = "0";
            wrapper.append(pre);
        }

        const button = document.createElement("button");
        button.className = "command-copy-button";
        button.type = "button";
        button.setAttribute("aria-label", "Copy command");
        button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="8" y="8" width="12" height="13" rx="2"></rect><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2"></path></svg>';
        wrapper.append(button);

        button.addEventListener("click", async () => {
            const code = pre.querySelector(":scope > code");
            const content = code ? code.cloneNode(true) : pre.cloneNode(true);
            content.querySelectorAll(".command-copy-button").forEach(copyButton => copyButton.remove());
            content.querySelectorAll("br").forEach(lineBreak => lineBreak.replaceWith("\n"));
            const text = content.textContent.trim();

            try {
                if (navigator.clipboard?.writeText) {
                    await navigator.clipboard.writeText(text);
                } else {
                    const input = document.createElement("textarea");
                    input.value = text;
                    input.style.position = "fixed";
                    input.style.opacity = "0";
                    document.body.append(input);
                    input.select();
                    const copied = document.execCommand("copy");
                    input.remove();
                    if (!copied) throw new Error("Clipboard copy failed");
                }

                button.setAttribute("aria-label", "Command copied");
                button.title = "Copied";
                window.setTimeout(() => {
                    button.setAttribute("aria-label", "Copy command");
                    button.title = "";
                }, 1600);
            } catch (error) {
                console.error("Failed to copy command", error);
                button.setAttribute("aria-label", "Copy command failed");
                button.title = "Copy failed";
            }
        });
    });
}

// ======================================
// Update Project Versions
// ======================================

function updateVersions() {

    const versions = {

        "lamina-version": getVersionTag("lamina"),
        "root-version": getVersionTag("rootChecker"),
        "tmm-version": getVersionTag("trustMyMsix")

    };

    Object.entries(versions).forEach(([id, tag]) => {

        const element = document.getElementById(id);

        if (element) {
            element.textContent = tag ? `Latest: ${tag}` : "";
            element.hidden = !tag;
        }

    });

    document.querySelectorAll("[data-repo-version]").forEach((element) => {
        const tag = getVersionTag(element.dataset.repoVersion);
        const version = tag && element.dataset.versionPair === "o" ? `${tag} & ${tag}o` : tag;
        element.textContent = version;
        element.hidden = !version;
    });

}

// ======================================
// Initialize
// ======================================

function initHeaderMenu() {

    const toggle = document.querySelector(".menu-toggle");
    const nav = document.querySelector(".header-nav");
    const backdrop = document.querySelector(".mobile-nav-backdrop");
    const closeButton = document.querySelector(".nav-close");

    const desktopDropdowns = [...document.querySelectorAll(".desktop-menu-dropdown")];
    const desktopPanelContainer = document.querySelector(".desktop-menu-panels");
    const desktopPanels = new Map(desktopDropdowns.map((dropdown) => [
        dropdown,
        dropdown.querySelector(".desktop-menu-panel")
    ]));
    let pinnedDropdown = null;
    let hoveredDropdown = null;
    let hoverTimeout;
    let suppressTriggerFocus = false;

    const updateDesktopMenus = () => {
        desktopDropdowns.forEach((dropdown) => {
            const trigger = dropdown.querySelector(".desktop-menu-trigger");
            const panel = desktopPanels.get(dropdown);
            const isPinned = dropdown === pinnedDropdown;
            const isHovered = dropdown === hoveredDropdown;

            const isVisible = hoveredDropdown ? isHovered : isPinned;
            trigger.setAttribute("aria-expanded", String(isVisible));
            trigger.dataset.pinned = String(isPinned);
            panel.classList.toggle("is-visible", isVisible);
            panel.classList.toggle("is-pinned", isPinned);
            panel.classList.toggle("is-hovered", isHovered);
        });
    };

    const positionPanel = (dropdown) => {
        const trigger = dropdown.querySelector(".desktop-menu-trigger");
        const panel = desktopPanels.get(dropdown);
        const header = document.querySelector(".site-header");
        if (!trigger || !panel || !header) return;

        const triggerBounds = trigger.getBoundingClientRect();
        const headerBounds = header.getBoundingClientRect();
        const left = Math.max(8, Math.min(triggerBounds.left, window.innerWidth - panel.offsetWidth - 8));
        panel.style.left = `${left}px`;
        panel.style.top = `${headerBounds.bottom + 8}px`;
    };

    const setHoveredDropdown = (dropdown) => {
        window.clearTimeout(hoverTimeout);
        hoveredDropdown = dropdown;
        if (dropdown) positionPanel(dropdown);
        updateDesktopMenus();
    };

    desktopDropdowns.forEach((dropdown) => {
        const trigger = dropdown.querySelector(".desktop-menu-trigger");
        const panel = dropdown.querySelector(".desktop-menu-panel");

        desktopPanelContainer.append(panel);
        trigger.addEventListener("pointerenter", () => setHoveredDropdown(dropdown));
        trigger.addEventListener("pointerleave", () => {
            hoverTimeout = window.setTimeout(() => setHoveredDropdown(null), 100);
        });
        trigger.addEventListener("focus", () => {
            if (!suppressTriggerFocus) setHoveredDropdown(dropdown);
        });
        trigger.addEventListener("blur", (event) => {
            if (!panel.contains(event.relatedTarget)) setHoveredDropdown(null);
        });
        trigger.addEventListener("click", () => {
            pinnedDropdown = pinnedDropdown === dropdown ? null : dropdown;
            updateDesktopMenus();
        });
        panel.addEventListener("pointerenter", () => setHoveredDropdown(dropdown));
        panel.addEventListener("pointerleave", () => {
            hoverTimeout = window.setTimeout(() => setHoveredDropdown(null), 100);
        });
        panel.addEventListener("focusout", (event) => {
            if (!panel.contains(event.relatedTarget)) setHoveredDropdown(null);
        });
    });

    document.addEventListener("pointerdown", (event) => {
        if (pinnedDropdown && !pinnedDropdown.contains(event.target) &&
            !desktopPanels.get(pinnedDropdown).contains(event.target)) {
            pinnedDropdown = null;
            updateDesktopMenus();
        }
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && (pinnedDropdown || hoveredDropdown)) {
            const activeDropdown = pinnedDropdown || hoveredDropdown;
            const trigger = activeDropdown.querySelector(".desktop-menu-trigger");
            pinnedDropdown = null;
            hoveredDropdown = null;
            updateDesktopMenus();
            suppressTriggerFocus = true;
            trigger.focus();
            suppressTriggerFocus = false;
        }
    });
    window.addEventListener("resize", () => {
        const activeDropdown = pinnedDropdown || hoveredDropdown;
        if (activeDropdown) positionPanel(activeDropdown);
    });
    if (!document.documentElement.classList.contains("lite-mode")) {
        let dropdownPositionFrame = 0;
        window.addEventListener("scroll", () => {
            if (dropdownPositionFrame) return;
            const activeDropdown = pinnedDropdown || hoveredDropdown;
            if (!activeDropdown) return;
            dropdownPositionFrame = window.requestAnimationFrame(() => {
                dropdownPositionFrame = 0;
                const currentDropdown = pinnedDropdown || hoveredDropdown;
                if (currentDropdown) positionPanel(currentDropdown);
            });
        }, { passive: true });
    }

    if (!toggle || !nav || !backdrop)
        return;

    const setOpen = (isOpen) => {
        const wasOpen = nav.classList.contains("open");
        nav.classList.toggle("open", isOpen);
        backdrop.classList.toggle("open", isOpen);
        toggle.setAttribute("aria-expanded", String(isOpen));
        document.body.style.overflow = isOpen ? "hidden" : "";
        if (wasOpen !== isOpen) playUiSound(isOpen ? "menuOpen" : "menuClose");
    };

    toggle.addEventListener("click", () => {
        setOpen(!nav.classList.contains("open"));
    });

    if (closeButton) {
        closeButton.addEventListener("click", () => setOpen(false));
    }

    backdrop.addEventListener("click", () => setOpen(false));

    nav.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => setOpen(false));
    });

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape")
            setOpen(false);
    });

}

document.addEventListener("DOMContentLoaded", () => {
    initUiSounds();
    initCommandCopyButtons();

    if (document.querySelector(".hero, [data-repo-version]")) {
        loadRepoData();
    }

    bindDownloadButtons();

});

// UI sounds are synthesized from a tiny JSON profile, so there are no audio
// files to download or autoplay. AudioContext starts only after user input.
let uiSoundProfile = {
    click: { frequency: 620, endFrequency: 470, duration: 0.05, gain: 0.03, wave: "triangle", overtone: 1.7, overtoneGain: 0.32 },
    menuOpen: { frequency: 330, endFrequency: 740, duration: 0.14, gain: 0.04, wave: "sine", overtone: 1.51, overtoneGain: 0.28 },
    menuClose: { frequency: 740, endFrequency: 310, duration: 0.12, gain: 0.035, wave: "sine", overtone: 0.67, overtoneGain: 0.24 },
    dialogOpen: { frequency: 280, endFrequency: 590, duration: 0.15, gain: 0.04, wave: "sine", overtone: 1.33, overtoneGain: 0.25 },
    dialogClose: { frequency: 590, endFrequency: 280, duration: 0.12, gain: 0.032, wave: "sine", overtone: 0.75, overtoneGain: 0.2 }
};
let uiAudioContext;

function initUiSounds() {
    const configUrl = new URL("../assets/data/ui-sounds.json", document.currentScript?.src || location.href);
    fetch(configUrl).then(response => response.ok ? response.json() : null)
        .then(profile => { if (profile && typeof profile === "object") uiSoundProfile = profile; })
        .catch(() => {});

    document.addEventListener("pointerdown", event => {
        const control = event.target.closest("button,a,[role='button'],summary,input[type='button'],input[type='submit']");
        if (!control || control.matches(":disabled,[aria-disabled='true'],.menu-toggle")) return;
        playUiSound("click");
    }, { capture: true });
    document.addEventListener("click", event => {
        if (event.detail !== 0) return; // pointer clicks were handled on pointerdown
        const control = event.target.closest("button,a,[role='button'],summary,input[type='button'],input[type='submit']");
        if (control && !control.matches(":disabled,[aria-disabled='true'],.menu-toggle")) playUiSound("click");
    }, { capture: true });

    document.addEventListener("site-settings-change", event => {
        if (event.detail?.lite === true) uiAudioContext?.suspend();
    });

    if (!window.matchMedia("(any-hover: hover) and (any-pointer: fine)").matches) return;

    let hoverFrame = 0;
    let hoverTarget = null;
    let pointerX = 0;
    let pointerY = 0;
    let hasPointerPosition = false;
    const clearHoverShadow = () => {
        if (hoverFrame) window.cancelAnimationFrame(hoverFrame);
        hoverFrame = 0;
        hoverTarget = null;
        document.querySelectorAll('[style*="--cursor-shadow-x"]').forEach(element => {
            element.style.removeProperty("--cursor-shadow-x");
            element.style.removeProperty("--cursor-shadow-y");
        });
    };
    document.addEventListener("site-settings-change", event => {
        if (event.detail?.lite === true) {
            clearHoverShadow();
        } else if (hasPointerPosition) {
            const element = document.elementFromPoint(pointerX, pointerY);
            hoverTarget = element?.closest("button,a,[role='button'],summary,input[type='button'],input[type='submit'],.project-card,.additional-card,.future,.error-shell") || null;
            if (hoverTarget) scheduleHoverShadow();
        }
    });

    const updateHoverShadow = () => {
        hoverFrame = 0;
        if (window.siteSettings?.lite === true) {
            clearHoverShadow();
            return;
        }
        if (!hoverTarget?.isConnected) return;

        const bounds = hoverTarget.getBoundingClientRect();
        const targetX = Math.max(-8, Math.min(8, pointerX - bounds.left - bounds.width / 2));
        const targetY = Math.max(-8, Math.min(8, pointerY - bounds.top - bounds.height / 2));
        const currentX = Number.parseFloat(hoverTarget.style.getPropertyValue("--cursor-shadow-x")) || 0;
        const currentY = Number.parseFloat(hoverTarget.style.getPropertyValue("--cursor-shadow-y")) || 0;
        const nextX = currentX + (targetX - currentX) * 0.18;
        const nextY = currentY + (targetY - currentY) * 0.18;
        hoverTarget.style.setProperty("--cursor-shadow-x", `${nextX}px`);
        hoverTarget.style.setProperty("--cursor-shadow-y", `${nextY}px`);

        if (Math.abs(targetX - nextX) > 0.2 || Math.abs(targetY - nextY) > 0.2) {
            hoverFrame = requestAnimationFrame(updateHoverShadow);
        }
    };
    function scheduleHoverShadow() {
        if (!hoverFrame) hoverFrame = requestAnimationFrame(updateHoverShadow);
    }

    document.addEventListener("pointermove", event => {
        if (window.siteSettings?.lite === true) return;
        const target = event.target.closest("button,a,[role='button'],summary,input[type='button'],input[type='submit'],.project-card,.additional-card,.future,.error-shell");
        if (!target) return;

        hoverTarget = target;
        pointerX = event.clientX;
        pointerY = event.clientY;
        hasPointerPosition = true;
        scheduleHoverShadow();
    }, { passive: true });
}

function playUiSound(name) {
    if (!document.documentElement.classList.contains("click-sounds-enabled")) return;
    const sound = uiSoundProfile[name];
    if (!sound) return;
    try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return;
        uiAudioContext ||= new AudioContextClass();
        if (uiAudioContext.state === "suspended") uiAudioContext.resume();
        const start = uiAudioContext.currentTime;
        const duration = Math.max(0.02, Math.min(0.16, Number(sound.duration) || 0.05));
        const tones = [{ frequency: sound.frequency, endFrequency: sound.endFrequency, gain: sound.gain }];
        if (sound.overtone) tones.push({ frequency: sound.frequency * sound.overtone, endFrequency: sound.endFrequency * sound.overtone, gain: sound.gain * (sound.overtoneGain || 0.25) });
        tones.forEach(tone => {
            const oscillator = uiAudioContext.createOscillator();
            const gain = uiAudioContext.createGain();
            oscillator.type = sound.wave || "sine";
            oscillator.frequency.setValueAtTime(Number(tone.frequency) || 480, start);
            oscillator.frequency.exponentialRampToValueAtTime(Math.max(80, Number(tone.endFrequency) || 360), start + duration);
            gain.gain.setValueAtTime(Math.max(0.001, Math.min(0.06, Number(tone.gain) || 0.03)), start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
            oscillator.connect(gain);
            gain.connect(uiAudioContext.destination);
            oscillator.start(start);
            oscillator.stop(start + duration);
        });
    } catch (_) { /* Sound is optional; controls must always work silently too. */ }
}

async function loadComponent(id, file) {
    const targetElement = document.getElementById(id);
    if (!targetElement) return;

    // Special handling for header to replace multiple elements
    if (id === "header") {
        document.querySelectorAll('.site-header, .mobile-nav-backdrop, .header-nav').forEach(el => el.remove());
    }

    try {
        const componentName = file.replace(/^components\//, "");
        const response = await fetch(new URL(componentName, componentsBaseURL), { cache: "no-cache" });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        targetElement.innerHTML = await response.text();
        if (id === "header") {
            initHeaderMenu();
            if (!document.documentElement.classList.contains("lite-mode")) {
                initScrollProgress();
            }
        }
        if (id === "footer") {
            if (!document.documentElement.classList.contains("lite-mode")) {
                initBackToTop();
            }
        }
    } catch (error) {
        console.error(`Failed to load component '${file}':`, error);
    }
}

function initBackToTop() {
    if (document.documentElement.classList.contains("lite-mode")) return;
    const button = document.querySelector(".back-to-top");
    if (!button || button.dataset.ready === "true") return;

    button.dataset.ready = "true";
    const footer = document.querySelector(".site-footer");
    const baseBottom = Number.parseFloat(getComputedStyle(button).bottom) || 32;
    let lastScrollY = window.scrollY;
    let visibilityFrame = 0;
    let trackScrollDirection = false;
    const updateVisibility = (trackDirection = false) => {
        const scrollY = window.scrollY;
        if (scrollY <= 360) {
            button.classList.remove("is-visible");
            lastScrollY = scrollY;
        } else if (!trackDirection) {
            lastScrollY = scrollY;
        } else if (Math.abs(scrollY - lastScrollY) > 2) {
            button.classList.toggle("is-visible", scrollY > lastScrollY);
            lastScrollY = scrollY;
        }

        if (!footer) return;
        const footerTop = footer.offsetTop;
        const footerNearViewport = footerTop < window.scrollY + window.innerHeight + baseBottom;
        let footerLift = 0;
        if (footerNearViewport) {
            const footerBounds = footer.getBoundingClientRect();
            const buttonHeight = button.offsetHeight;
            const overlap = window.innerHeight - baseBottom - footerBounds.top + 16;
            footerLift = footerBounds.bottom > 0
                ? Math.min(window.innerHeight - buttonHeight - 16, Math.max(0, overlap))
                : 0;
        }
        button.style.setProperty("--footer-lift", `${Math.max(0, footerLift)}px`);
    };

    const scheduleVisibilityUpdate = (trackDirection = false) => {
        trackScrollDirection ||= trackDirection;
        if (visibilityFrame) return;
        visibilityFrame = window.requestAnimationFrame(() => {
            visibilityFrame = 0;
            const shouldTrackDirection = trackScrollDirection;
            trackScrollDirection = false;
            updateVisibility(shouldTrackDirection);
        });
    };

    window.addEventListener("scroll", () => scheduleVisibilityUpdate(true), { passive: true });
    window.addEventListener("resize", () => scheduleVisibilityUpdate());
    updateVisibility();
    button.addEventListener("click", () => {
        window.scrollTo({
            top: 0,
            behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
        });
    });
}

function initScrollProgress() {
    if (document.documentElement.classList.contains("lite-mode")) return;
    if (window.__scrollProgressInitialized)
        return;

    const header = document.querySelector('.site-header');
    const meter = header?.querySelector('.scroll-meter');
    const fill = meter?.querySelector('.scroll-meter-fill');

    if (!header || !meter || !fill)
        return;

    window.__scrollProgressInitialized = true;

    const updateProgress = () => {
        const doc = document.documentElement;
        const scrollTop = window.scrollY || window.pageYOffset || doc.scrollTop;
        const scrollHeight = doc.scrollHeight - window.innerHeight;
        const progress = scrollHeight > 0 ? Math.min(100, (scrollTop / scrollHeight) * 100) : 0;

        fill.style.width = `${progress}%`;
    };

    let progressFrame = 0;
    const scheduleProgressUpdate = () => {
        if (progressFrame) return;
        progressFrame = window.requestAnimationFrame(() => {
            progressFrame = 0;
            updateProgress();
        });
    };

    updateProgress();
    window.addEventListener('scroll', scheduleProgressUpdate, { passive: true });
    window.addEventListener('resize', scheduleProgressUpdate);
}

if (document.getElementById("header")) {

    loadComponent(
        "header",
        "components/header.html"
    );

}

if (document.getElementById("footer")) {

    loadComponent(
        "footer",
        "components/footer.html"
    );

}
