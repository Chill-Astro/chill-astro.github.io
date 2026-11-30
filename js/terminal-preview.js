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

function createTerminalPreview(containerId) {
    const container = document.getElementById(containerId);

    if (!container) {
        return;
    }

    const paletteOptions = terminalPalettes.map((palette, index) => `
        <button class="terminal-palette-option" type="button" role="menuitemradio"
            data-palette-option="${palette.id}" aria-checked="${index === 0}">
            <span>${palette.name}</span>
            <span class="terminal-palette-radio" aria-hidden="true"></span>
        </button>
    `).join("");

    const previewMarkup = `
            <div class="terminal-preview minima-preview" data-palette="tokyo">
                <div class="terminal-titlebar">
                    <div class="terminal-tab">
                        <span class="terminal-tab-icon" aria-hidden="true">&gt;_</span>
                        <span>Terminal</span>
                        <span class="terminal-tab-close" aria-hidden="true"></span>
                    </div>
                    <div class="terminal-tab-actions">
                        <span class="terminal-new-tab">+</span>
                        <div class="terminal-palette-picker">
                            <button class="terminal-palette-trigger" type="button"
                                aria-label="Choose color scheme: Tokyo Night Storm"
                                aria-haspopup="menu" aria-expanded="false">
                                <span class="terminal-palette-chevron" aria-hidden="true"></span>
                            </button>
                            <div class="terminal-palette-menu" role="menu" aria-label="Terminal color schemes" hidden>
                                ${paletteOptions}
                            </div>
                        </div>
                    </div>
                    <div class="terminal-controls">
                        <span class="control minimize" aria-hidden="true"></span>
                        <span class="control maximize" aria-hidden="true"></span>
                        <span class="control close" aria-hidden="true"></span>
                    </div>
                </div>
                <div class="terminal-body">
                    <div class="terminal-line">
                        <span class="user">minima</span>
                        <span class="plain">@</span>
                        <span class="host">simplicity</span>
                        <span class="space"></span>
                        <span class="path">~</span>
                        <span class="space"></span>
                        <span class="arrow1">›</span>
                        <span class="space"></span>
                        <span class="time">in 1.008s</span>
                        <span class="space"></span>
                        <span class="arrow2">›</span>
                        <span class="space"></span>
                        <span class="git">main</span>
                        <span class="space"></span>
                        <span class="prompt">$</span>
                        <span class="cursor"></span>
                    </div>
                </div>
            </div>
        `;

    container.innerHTML = previewMarkup;

    const preview = container.querySelector(".terminal-preview");
    const picker = preview.querySelector(".terminal-palette-picker");
    const trigger = picker.querySelector(".terminal-palette-trigger");
    const menu = picker.querySelector(".terminal-palette-menu");
    const options = [...menu.querySelectorAll("[data-palette-option]")];

    const closeMenu = (returnFocus = false) => {
        menu.hidden = true;
        trigger.setAttribute("aria-expanded", "false");
        if (returnFocus) trigger.focus();
    };

    trigger.addEventListener("click", () => {
        menu.hidden = !menu.hidden;
        trigger.setAttribute("aria-expanded", String(!menu.hidden));
        if (!menu.hidden) options.find(option => option.getAttribute("aria-checked") === "true")?.focus();
    });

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
}
