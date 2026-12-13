const terminalPalettes = [
    { id: "tokyo", name: "Tokyo Night Storm" },
    { id: "catppuccin", name: "Catppuccin Mocha" },
    { id: "dracula", name: "Dracula" },
    { id: "vscode", name: "VS Code Dark+" },
    { id: "solarized", name: "Solarized Dark" },
    { id: "nord", name: "Nord" },
    { id: "gruvbox", name: "Gruvbox Dark" },
    { id: "onedark", name: "One Dark" },
    { id: "monokai", name: "Monokai" }
];

const terminalThemeColors = {
    background: "var(--preview-bg)",
    bar: "var(--preview-bar)",
    text: "var(--preview-text)",
    foreground: "var(--preview-text)",
    path: "var(--preview-path)",
    accent: "var(--preview-accent)",
    accentTwo: "var(--preview-accent-two)",
    error: "var(--preview-error)",
    red: "var(--preview-red)",
    green: "var(--preview-accent-two)",
    blue: "var(--preview-blue)",
    cyan: "var(--preview-cyan)",
    yellow: "var(--preview-yellow)",
    orange: "var(--preview-yellow)",
    purple: "var(--preview-magenta)",
    magenta: "var(--preview-magenta)",
    white: "var(--preview-white)",
    black: "var(--preview-black)",
    lightblue: "color-mix(in srgb, var(--preview-blue) 65%, var(--preview-white))",
    lightwhite: "var(--preview-white)",
    gray: "var(--preview-text)",
    grey: "var(--preview-text)",
    border: "var(--preview-border)",
    hover: "var(--preview-hover)"
};

function resolveTerminalColor(value, palette = {}) {
    if (typeof value !== "string" || !value.trim()) return "";
    const paletteName = value.match(/^p:([\w-]+)$/)?.[1];
    if (paletteName) return resolveTerminalColor(palette[paletteName] || paletteName, palette);
    const themeColor = value.match(/^theme\.([a-zA-Z]+)$/)?.[1];
    if (themeColor) return terminalThemeColors[themeColor] || "";
    const genericColor = terminalThemeColors[value.toLowerCase()];
    if (genericColor) return genericColor;
    return CSS.supports("color", value) ? value : "";
}

// HTML owns the preview structure; callers send only the values and toggles.
// Steps render in order immediately and accept command/output/prompt/color fields.
// Blocks/segments mirror useful OMP layout fields; dynamic templates are resolved by the sender hook.
// Colors accept theme.<token>, p:<palette-name>, or CSS colors; blank is unset.
// hooks.onStep and hooks.onComplete run after their matching render work.
function createTerminalPreview(containerId, config = {}) {
    const container = document.getElementById(containerId);
    const template = document.getElementById("terminal-preview-template");
    if (!container || !template?.content?.firstElementChild) return null;

    const preview = template.content.firstElementChild.cloneNode(true);
    container.replaceChildren(preview);

    const values = {
        username: "",
        host: "",
        path: "",
        prompt: "",
        showTime: false,
        time: "",
        showGit: false,
        gitBranch: "",
        leftSegments: null,
        rightSegments: [],
        steps: null,
        ...config
    };
    const colorPalette = config.palette && typeof config.palette === "object" ? config.palette : {};
    const segmentTones = new Set(["text", "path", "accent", "accent-two", "error"]);
    const resolveText = (segment, context) => {
        if (segment.text !== undefined && segment.text !== null) return String(segment.text);
        if (segment.resolved !== undefined && segment.resolved !== null) return String(segment.resolved);
        if (typeof segment.template === "string" && typeof config.hooks?.resolveTemplate === "function") {
            return String(config.hooks.resolveTemplate(segment.template, segment, context) ?? "");
        }
        return "";
    };
    const renderSegments = (receiver, segments = []) => {
        receiver.replaceChildren();
        if (!Array.isArray(segments)) return;
        for (const segment of segments) {
            if (!segment) continue;
            const text = resolveText(segment, { preview, config });
            if (!text.trim()) continue;
            const element = document.createElement("span");
            const tone = segmentTones.has(segment.tone) ? segment.tone : "text";
            const foreground = resolveTerminalColor(segment.foreground ?? segment.fg, colorPalette);
            const background = resolveTerminalColor(segment.background ?? segment.bg, colorPalette);
            const hasBackground = Boolean(background);
            element.className = `terminal-segment terminal-segment--${tone}${segment.style ? ` terminal-segment--${segment.style}` : ""}${segment.bold ? " is-bold" : ""}${hasBackground ? " is-filled" : ""}`;
            element.textContent = text;
            if (foreground) element.style.setProperty("--segment-foreground", foreground);
            if (hasBackground) element.style.setProperty("--segment-background", background);
            receiver.append(element);
        }
    };

    const renderBlocks = (line, blocks, context) => {
        const left = line.querySelector('[data-terminal-blocks="left"]');
        const right = line.querySelector('[data-terminal-blocks="right"]');
        left.replaceChildren();
        right.replaceChildren();
        if (!Array.isArray(blocks)) return;
        for (const block of blocks) {
            if (!block || !Array.isArray(block.segments)) continue;
            const side = block.alignment === "right" || block.type === "rprompt" ? right : left;
            const group = document.createElement("span");
            group.className = "terminal-segments";
            let previousBackground = "";
            for (const segment of block.segments) {
                if (!segment) continue;
                const text = resolveText(segment, { ...context, block });
                if (!text.trim()) continue;
                const background = resolveTerminalColor(segment.background ?? segment.bg, colorPalette);
                const foreground = resolveTerminalColor(segment.foreground ?? segment.fg, colorPalette);
                const style = segment.style || "";
                const leadingSymbol = segment.leading_powerline_symbol || segment.leading_diamond;
                if (leadingSymbol) {
                    const edge = document.createElement("span");
                    edge.className = `terminal-separator ${segment.leading_powerline_symbol ? "terminal-separator--leading-powerline" : "terminal-separator--leading"}`;
                    edge.textContent = leadingSymbol;
                    if (background) edge.style.setProperty("--separator-foreground", background);
                    group.append(edge);
                }
                const item = document.createElement("span");
                item.className = `terminal-segment${style ? ` terminal-segment--${style}` : ""}${background ? " is-filled" : ""}${segment.bold ? " is-bold" : ""}`;
                item.textContent = text;
                if (foreground) item.style.setProperty("--segment-foreground", foreground);
                if (background) item.style.setProperty("--segment-background", background);
                group.append(item);
                if (segment.powerline_symbol) {
                    const separator = document.createElement("span");
                    separator.className = "terminal-separator terminal-separator--powerline";
                    separator.textContent = segment.powerline_symbol;
                    if (background) separator.style.setProperty("--separator-foreground", background);
                    if (previousBackground) separator.style.setProperty("--separator-background", previousBackground);
                    group.append(separator);
                }
                if (segment.trailing_diamond) {
                    const edge = document.createElement("span");
                    edge.className = "terminal-separator terminal-separator--trailing";
                    edge.textContent = segment.trailing_diamond;
                    if (background) edge.style.setProperty("--separator-foreground", background);
                    group.append(edge);
                }
                previousBackground = background;
            }
            if (group.childElementCount) side.append(group);
        }
    };

    const linesReceiver = preview.querySelector("[data-terminal-lines]");
    const lineTemplate = linesReceiver.querySelector("[data-terminal-line-template]");
    const outputLine = (step = {}, cursorVisible = true) => {
        const line = lineTemplate.content.firstElementChild.cloneNode(true);
        const lineValues = { ...values, ...step };
        const blocks = Array.isArray(lineValues.blocks) ? lineValues.blocks : config.blocks;
        const hasBlocks = Array.isArray(blocks);
        const leftSegments = Array.isArray(lineValues.leftSegments)
            ? [...lineValues.leftSegments]
            : [];
        if (!Array.isArray(lineValues.leftSegments)) {
            const identity = [lineValues.username, lineValues.host].filter(value => String(value ?? "").trim()).join("@");
            if (identity) leftSegments.push({ text: identity, tone: "text" });
            if (String(lineValues.path ?? "").trim()) leftSegments.push({ text: ` ${lineValues.path}`, tone: "path" });
            if (lineValues.showTime && String(lineValues.time ?? "").trim()) leftSegments.push({ text: ` \u203a ${lineValues.time}`, tone: "accent" });
            if (lineValues.showGit && String(lineValues.gitBranch ?? "").trim()) leftSegments.push({ text: ` \u203a ${lineValues.gitBranch}`, tone: "accent-two" });
        }
        if (!hasBlocks && String(lineValues.prompt ?? "").trim()) {
            leftSegments.push({
                text: ` ${lineValues.prompt}`,
                tone: (lineValues.promptError ?? lineValues.promptIsError) ? "error" : "text"
            });
        }

        if (hasBlocks) {
            renderBlocks(line, blocks, { step, lineValues, config });
        } else {
            renderSegments(line.querySelector('[data-terminal-blocks="left"]'), leftSegments);
            renderSegments(line.querySelector('[data-terminal-blocks="right"]'), lineValues.rightSegments);
        }
        line.querySelector("[data-terminal-command]").textContent = String(lineValues.command ?? "");
        line.querySelector(".cursor").classList.toggle("is-hidden", !cursorVisible);

        const lineForeground = resolveTerminalColor(lineValues.foreground ?? lineValues.fg, colorPalette);
        const lineBackground = resolveTerminalColor(lineValues.background ?? lineValues.bg, colorPalette);
        if (lineForeground) line.style.setProperty("--line-foreground", lineForeground);
        if (lineBackground) {
            line.style.setProperty("--line-background", lineBackground);
            line.classList.add("has-background");
        }
        return line;
    };

    const appendOutput = (step = {}) => {
        if (Array.isArray(step.output)) {
            if (!step.output.some(item => item && resolveText(item, { step, config }).trim())) return null;
            const output = document.createElement("div");
            output.className = "terminal-output-line terminal-output-line--segments";
            renderSegments(output, step.output);
            if (!output.childElementCount) return null;
            return output;
        }
        if (step.output === undefined || step.output === null || String(step.output).trim() === "") return null;
        const output = document.createElement("div");
        output.className = "terminal-output-line";
        output.textContent = String(step.output);
        const foreground = resolveTerminalColor(step.outputForeground ?? step.outputFg, colorPalette);
        const background = resolveTerminalColor(step.outputBackground ?? step.outputBg, colorPalette);
        if (foreground) output.style.setProperty("--line-foreground", foreground);
        if (background) {
            output.style.setProperty("--line-background", background);
            output.classList.add("has-background");
        }
        return output;
    };

    const steps = Array.isArray(values.steps) ? values.steps : [values];
    steps.forEach((step, index) => {
        if (!step || typeof step !== "object") return;
        const line = outputLine(step, index === steps.length - 1);
        linesReceiver.append(line);
        const output = appendOutput(step);
        if (output) linesReceiver.append(output);
        if (typeof config.hooks?.onStep === "function") config.hooks.onStep({ step, index, line, output, preview });
    });
    if (typeof config.hooks?.onComplete === "function") config.hooks.onComplete(preview);

    const initialPalette = terminalPalettes.some(item => item.id === values.palette) ? values.palette : "tokyo";
    preview.dataset.palette = initialPalette;

    const picker = preview.querySelector(".terminal-palette-picker");
    const trigger = picker.querySelector(".terminal-palette-trigger");
    const menu = picker.querySelector(".terminal-palette-menu");
    const options = [...menu.querySelectorAll("[data-palette-option]")];
    const activePalette = terminalPalettes.find(item => item.id === initialPalette);
    options.forEach(option => option.setAttribute("aria-checked", String(option.dataset.paletteOption === initialPalette)));
    trigger.setAttribute("aria-label", `Choose color scheme: ${activePalette.name}`);

    const closeMenu = (returnFocus = false) => {
        menu.hidden = true;
        menu.classList.remove("opens-up");
        trigger.setAttribute("aria-expanded", "false");
        if (returnFocus) trigger.focus();
    };

    const positionMenu = () => {
        const pickerRect = picker.getBoundingClientRect();
        const menuWidth = menu.getBoundingClientRect().width;
        const edge = 8;
        const left = Math.max(edge - pickerRect.left, Math.min(0, window.innerWidth - edge - pickerRect.left - menuWidth));
        menu.style.left = `${left}px`;
        menu.style.right = "auto";

        const menuHeight = menu.getBoundingClientRect().height;
        const spaceBelow = window.innerHeight - pickerRect.bottom - edge;
        menu.classList.toggle("opens-up", spaceBelow < menuHeight + 6 && pickerRect.top > menuHeight + 6);
    };

    const toggleMenu = () => {
        menu.hidden = !menu.hidden;
        trigger.setAttribute("aria-expanded", String(!menu.hidden));
        if (!menu.hidden) {
            positionMenu();
            options.find(option => option.getAttribute("aria-checked") === "true")?.focus();
        }
    };
    trigger.addEventListener("click", toggleMenu);

    menu.addEventListener("click", event => {
        const option = event.target.closest("[data-palette-option]");
        if (!option) return;
        const palette = terminalPalettes.find(item => item.id === option.dataset.paletteOption);
        if (!palette) return;
        preview.dataset.palette = palette.id;
        options.forEach(item => item.setAttribute("aria-checked", String(item === option)));
        trigger.setAttribute("aria-label", `Choose color scheme: ${palette.name}`);
        closeMenu(true);
    });

    menu.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            event.preventDefault();
            closeMenu(true);
            return;
        }
        if (!["ArrowDown", "ArrowUp"].includes(event.key)) return;
        event.preventDefault();
        const current = options.indexOf(document.activeElement);
        const direction = event.key === "ArrowDown" ? 1 : -1;
        options[(current + direction + options.length) % options.length].focus();
    });

    document.addEventListener("click", event => {
        if (!picker.contains(event.target)) closeMenu();
    });

    return preview;
}
