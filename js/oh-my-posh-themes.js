// ======================================
// Chill-Astro Software
// oh-my-posh-themes.js
// ======================================

// ======================================
// Terminal Previews
// ======================================

function stringifyThemeConfig(config) {
    return JSON.stringify(config, null, 2).replace(/[^\x00-\x7F]/g, character => {
        const codePoint = character.codePointAt(0);
        if (codePoint > 0xFFFF) {
            const adjusted = codePoint - 0x10000;
            const high = 0xD800 + (adjusted >> 10);
            const low = 0xDC00 + (adjusted & 0x3FF);
            return `\\u${high.toString(16)}\\u${low.toString(16)}`;
        }
        return `\\u${codePoint.toString(16).padStart(4, "0")}`;
    });
}

const minimaThemeConfig = {
    "$schema": "https://raw.githubusercontent.com/JanDeDobbeleer/oh-my-posh/main/themes/schema.json",
    "blocks": [
        {
            "alignment": "left",
            "newline": false,
            "segments": [
                {
                    "foreground": "white",
                    "style": "plain",
                    "template": "{{ .UserName }}@{{ .HostName }} ",
                    "type": "session"
                },
                {
                    "foreground": "cyan",
                    "options": {
                        "style": "full"
                    },
                    "style": "plain",
                    "template": "{{ .Path }} ",
                    "type": "path"
                },
                {
                    "foreground": "blue",
                    "style": "plain",
                    "template": "› in {{ .FormattedMs }} ",
                    "type": "executiontime"
                },
                {
                    "foreground": "green",
                    "options": {
                        "branch_icon": "› "
                    },
                    "template": "{{ .HEAD }} ",
                    "style": "plain",
                    "type": "git"
                },
                {
                    "foreground": "white",
                    "foreground_templates": [
                        "{{ if gt .Code 0 }}red{{ end }}"
                    ],
                    "properties": {
                        "always_enabled": true
                    },
                    "style": "plain",
                    "template": "{{ if .Root }}#{{ else }}${{ end }}",
                    "type": "status"
                }
            ],
            "type": "prompt"
        }
    ],
    "final_space": true,
    "version": 4
};

const minimaThemeJson = stringifyThemeConfig(minimaThemeConfig);

const maximaThemeConfig = {
    "$schema": "https://raw.githubusercontent.com/JanDeDobbeleer/oh-my-posh/main/themes/schema.json",
    "blocks": [
        {
            "alignment": "left",
            "segments": [
                {
                    "background": "lightWhite",
                    "foreground": "black",
                    "leading_powerline_symbol": "\ue0b2",
                    "powerline_symbol": "\ue0b0",
                    "style": "powerline",
                    "template": " {{ .Icon }} ",
                    "type": "os"
                },
                {
                    "background": "blue",
                    "foreground": "black",
                    "powerline_symbol": "\ue0b0",
                    "style": "powerline",
                    "template": " {{ .UserName }}@{{ .HostName }} ",
                    "type": "session"
                },
                {
                    "background": "cyan",
                    "foreground": "black",
                    "options": {
                        "home_icon": "~",
                        "style": "full"
                    },
                    "powerline_symbol": "\ue0b0",
                    "style": "powerline",
                    "template": " {{ .Path }} ",
                    "type": "path"
                },
                {
                    "background": "lightBlue",
                    "foreground": "black",
                    "options": {
                        "style": "round",
                        "threshold": 500
                    },
                    "powerline_symbol": "\ue0b0",
                    "style": "powerline",
                    "template": " \uf017 {{ .FormattedMs }} ",
                    "type": "executiontime"
                },
                {
                    "background": "green",
                    "foreground": "black",
                    "options": {
                        "branch_icon": "\ue725 ",
                        "cherry_pick_icon": "\ue29b ",
                        "commit_icon": "\uf417 ",
                        "merge_icon": "\ue727 ",
                        "no_commits_icon": "\uf0c3 ",
                        "rebase_icon": "\ue728 ",
                        "revert_icon": "\uf0e2 ",
                        "tag_icon": "\uf412 "
                    },
                    "powerline_symbol": "\ue0b0",
                    "style": "powerline",
                    "template": " {{ .HEAD }} ",
                    "type": "git"
                },
                {
                    "background": "lightWhite",
                    "background_templates": [
                        "{{ if gt .Code 0 }}red{{ end }}",
                        "{{ if .Root }}yellow{{ end }}"
                    ],
                    "foreground": "black",
                    "foreground_templates": [
                        "{{ if gt .Code 0 }}white{{ end }}"
                    ],
                    "options": {
                        "always_enabled": true
                    },
                    "powerline_symbol": "\ue0b0",
                    "style": "powerline",
                    "template": " {{ if .Root }}#{{ else }}${{ end }} ",
                    "type": "status"
                }
            ],
            "type": "prompt"
        }
    ],
    "final_space": true,
    "version": 4
};

const maximaThemeJson = stringifyThemeConfig(maximaThemeConfig);

const bubblyThemeConfig = {
    "$schema": "https://raw.githubusercontent.com/JanDeDobbeleer/oh-my-posh/main/themes/schema.json",
    "palette": {
        "cyan": "cyan",
        "green": "green",
        "yellow": "yellow",
        "red": "red",
        "text": "black",
        "white": "white"
    },
    "blocks": [{
        "alignment": "left",
        "segments": [
            { "background": "p:yellow", "foreground": "p:text", "leading_diamond": "\uE0B6", "trailing_diamond": "\uE0B4", "style": "diamond", "template": "\uF0E7", "type": "root" },
            { "foreground": "p:white", "style": "plain", "template": "{{ if .Root }} \u276f {{ end }}", "type": "text" },
            { "background": "p:cyan", "foreground": "p:text", "leading_diamond": "\uE0B6", "trailing_diamond": "\uE0B4", "style": "diamond", "options": { "home_icon": "~", "style": "full" }, "template": "{{ .Path }}", "type": "path" },
            { "foreground": "p:white", "style": "plain", "template": `{{ if and .Segments.Git.HEAD (ne .Segments.Git.HEAD "master") }} \u276f {{ end }}`, "type": "text" },
            { "background": "p:green", "foreground": "p:text", "leading_diamond": "\uE0B6", "trailing_diamond": "\uE0B4", "style": "diamond", "options": { "branch_icon": "\uE725 ", "cherry_pick_icon": "\uE29B ", "commit_icon": "\uF417 ", "merge_icon": "\uE727 ", "no_commits_icon": "\uF0C3 ", "rebase_icon": "\uE728 ", "revert_icon": "\uF0E2 ", "tag_icon": "\uF412 " }, "template": `{{ if and .HEAD (ne .HEAD "master") }}{{ .HEAD }}{{ end }}`, "type": "git" },
            { "foreground": "p:white", "foreground_templates": ["{{ if gt .Code 0 }}p:red{{ end }}"], "style": "plain", "template": " \u276f", "type": "text" }
        ],
        "type": "prompt"
    }],
    "final_space": true,
    "version": 4
};

const bubblyThemeJson = stringifyThemeConfig(bubblyThemeConfig);

function highlightJsonLine(line, element) {
    const tokenPattern = /("(?:\\.|[^"\\])*"(?=\s*:)|"(?:\\.|[^"\\])*"|-?\b\d+(?:\.\d+)?\b|\b(?:true|false|null)\b|[{}\[\],:])/g;
    let cursor = 0;

    for (const match of line.matchAll(tokenPattern)) {
        const index = match.index;
        if (index > cursor) element.append(document.createTextNode(line.slice(cursor, index)));

        const token = match[0];
        const span = document.createElement("span");
        if (token.startsWith('"')) {
            span.className = /^\s*:/.test(line.slice(index + token.length)) ? "is-key" : "is-string";
        } else if (/^-?\d/.test(token)) {
            span.className = "is-number";
        } else if (/^(true|false|null)$/.test(token)) {
            span.className = "is-literal";
        } else {
            span.className = "is-punctuation";
        }
        span.textContent = token;
        element.append(span);
        cursor = index + token.length;
    }

    if (cursor < line.length) element.append(document.createTextNode(line.slice(cursor)));
    if (!line) element.append(document.createTextNode(" "));
}

function initMinimaCodeDialog() {
    const dialog = document.getElementById("minima-code-dialog");
    if (!dialog) return;

    const lines = dialog.querySelector("[data-minima-code-lines]");
    const status = dialog.querySelector("[data-minima-code-status]");
    minimaThemeJson.split("\n").forEach((line, index) => {
        const row = document.createElement("div");
        row.className = "minima-code-line";
        const number = document.createElement("span");
        number.className = "minima-code-number";
        number.textContent = String(index + 1);
        const content = document.createElement("code");
        content.className = "minima-code-content";
        highlightJsonLine(line, content);
        row.append(number, content);
        lines.append(row);
    });

    const opener = document.querySelector("[data-open-minima-code]");
    opener?.addEventListener("click", () => {
        const wasOpen = !dialog.hidden;
        status.textContent = "";
        dialog.hidden = false;
        if (!wasOpen) window.playUiSound?.("dialogOpen");
        requestAnimationFrame(() => {
            dialog.classList.add("is-open");
            dialog.querySelector(".minima-code-editor")?.focus();
        });
    });
    const closeCode = () => {
        const wasOpen = !dialog.hidden;
        dialog.classList.remove("is-open");
        dialog.hidden = true;
        if (wasOpen) window.playUiSound?.("dialogClose");
        opener?.focus();
    };
    dialog.querySelector("[data-close-minima-code]")?.addEventListener("click", closeCode);
    dialog.addEventListener("click", event => {
        if (event.target === dialog) closeCode();
    });
    dialog.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            if (document.getElementById("downloadOverlay")?.classList.contains("show")) return;
            event.preventDefault();
            closeCode();
        }
    });

    dialog.querySelector("[data-copy-minima-code]")?.addEventListener("click", async () => {
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(minimaThemeJson);
            } else {
                const temporaryInput = document.createElement("textarea");
                temporaryInput.value = minimaThemeJson;
                temporaryInput.style.position = "fixed";
                temporaryInput.style.opacity = "0";
                document.body.append(temporaryInput);
                temporaryInput.select();
                const copied = document.execCommand("copy");
                temporaryInput.remove();
                if (!copied) throw new Error("Clipboard copy failed");
            }
            status.textContent = "Copied to clipboard";
        } catch {
            status.textContent = "Copy failed. Select the code and copy it manually.";
        }
    });

    const downloadMinimaTheme = () => {
        const file = new Blob([minimaThemeJson], { type: "application/json" });
        const url = URL.createObjectURL(file);
        const link = document.createElement("a");
        link.href = url;
        link.download = "Minima.omp.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    };

    dialog.querySelector("[data-download-minima-code]")?.addEventListener("click", downloadMinimaTheme);

    const maximaDialog = document.getElementById("maxima-code-dialog");
    const maximaLines = maximaDialog?.querySelector("[data-maxima-code-lines]");
    const maximaStatus = maximaDialog?.querySelector("[data-maxima-code-status]");
    if (maximaDialog && maximaLines && maximaStatus) {
        maximaThemeJson.split("\n").forEach((line, index) => {
            const row = document.createElement("div");
            row.className = "minima-code-line";
            const number = document.createElement("span");
            number.className = "minima-code-number";
            number.textContent = String(index + 1);
            const content = document.createElement("code");
            content.className = "minima-code-content";
            highlightJsonLine(line, content);
            row.append(number, content);
            maximaLines.append(row);
        });

        const maximaOpener = document.querySelector("[data-open-maxima-code]");
        const closeMaxima = () => {
            const wasOpen = !maximaDialog.hidden;
            maximaDialog.classList.remove("is-open");
            maximaDialog.hidden = true;
            if (wasOpen) window.playUiSound?.("dialogClose");
            maximaOpener?.focus();
        };
        maximaOpener?.addEventListener("click", () => {
            const wasOpen = !maximaDialog.hidden;
            maximaStatus.textContent = "";
            maximaDialog.hidden = false;
            if (!wasOpen) window.playUiSound?.("dialogOpen");
            requestAnimationFrame(() => {
                maximaDialog.classList.add("is-open");
                maximaDialog.querySelector(".minima-code-editor")?.focus();
            });
        });
        maximaDialog.querySelector("[data-close-maxima-code]")?.addEventListener("click", closeMaxima);
        maximaDialog.addEventListener("click", event => {
            if (event.target === maximaDialog) closeMaxima();
        });
        maximaDialog.addEventListener("keydown", event => {
            if (event.key === "Escape") {
                event.preventDefault();
                closeMaxima();
            }
        });
        maximaDialog.querySelector("[data-copy-maxima-code]")?.addEventListener("click", async () => {
            try {
                if (navigator.clipboard?.writeText) {
                    await navigator.clipboard.writeText(maximaThemeJson);
                } else {
                    const temporaryInput = document.createElement("textarea");
                    temporaryInput.value = maximaThemeJson;
                    temporaryInput.style.position = "fixed";
                    temporaryInput.style.opacity = "0";
                    document.body.append(temporaryInput);
                    temporaryInput.select();
                    const copied = document.execCommand("copy");
                    temporaryInput.remove();
                    if (!copied) throw new Error("Clipboard copy failed");
                }
                maximaStatus.textContent = "Copied to clipboard";
            } catch {
                maximaStatus.textContent = "Copy failed. Select the code and copy it manually.";
            }
        });
        maximaDialog.querySelector("[data-download-maxima-code]")?.addEventListener("click", () => {
            const url = URL.createObjectURL(new Blob([maximaThemeJson], { type: "application/json" }));
            const link = document.createElement("a");
            link.href = url;
            link.download = "Maxima.omp.json";
            link.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        });
    }

    const bubblyDialog = document.getElementById("bubbly-code-dialog");
    if (!bubblyDialog) return;
    const bubblyLines = bubblyDialog.querySelector("[data-bubbly-code-lines]");
    const bubblyStatus = bubblyDialog.querySelector("[data-bubbly-code-status]");
    bubblyThemeJson.split("\n").forEach((line, index) => {
        const row = document.createElement("div");
        row.className = "minima-code-line";
        const number = document.createElement("span");
        number.className = "minima-code-number";
        number.textContent = String(index + 1);
        const content = document.createElement("code");
        content.className = "minima-code-content";
        highlightJsonLine(line, content);
        row.append(number, content);
        bubblyLines.append(row);
    });
    const bubblyOpener = document.querySelector("[data-open-bubbly-code]");
    const closeBubbly = () => {
        const wasOpen = !bubblyDialog.hidden;
        bubblyDialog.classList.remove("is-open");
        bubblyDialog.hidden = true;
        if (wasOpen) window.playUiSound?.("dialogClose");
        bubblyOpener?.focus();
    };
    bubblyOpener?.addEventListener("click", () => {
        const wasOpen = !bubblyDialog.hidden;
        bubblyStatus.textContent = "";
        bubblyDialog.hidden = false;
        if (!wasOpen) window.playUiSound?.("dialogOpen");
        requestAnimationFrame(() => {
            bubblyDialog.classList.add("is-open");
            bubblyDialog.querySelector(".minima-code-editor")?.focus();
        });
    });
    bubblyDialog.querySelector("[data-close-bubbly-code]")?.addEventListener("click", closeBubbly);
    bubblyDialog.addEventListener("click", event => {
        if (event.target === bubblyDialog) closeBubbly();
    });
    bubblyDialog.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            event.preventDefault();
            closeBubbly();
        }
    });
    bubblyDialog.querySelector("[data-copy-bubbly-code]")?.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(bubblyThemeJson);
            bubblyStatus.textContent = "Copied to clipboard";
        } catch {
            bubblyStatus.textContent = "Copy failed. Select the code and copy it manually.";
        }
    });
    bubblyDialog.querySelector("[data-download-bubbly-code]")?.addEventListener("click", () => {
        const url = URL.createObjectURL(new Blob([bubblyThemeJson], { type: "application/json" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "Bubbly.omp.json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
}

function loadTerminalPreviews() {

    if (typeof createTerminalPreview !== "function") return;

    createTerminalPreview("terminal-minima", {
        username: "dev",
        host: "potato-pc",
        path: "~/projects/download-more-ram",
        prompt: "$",
        promptError: false,
        showTime: false,
        showGit: true,
        gitBranch: "main",
        rightSegments: [],
        steps: [
            {
                command: "sleep 1",
                prompt: "$",
                showTime: false,
                showGit: true,
                background: ""
            },
            {
                command: "touch grass",
                output: "touch grass : Command not found",
                outputForeground: "theme.error",
                prompt: "$",
                time: "in 1.02s",
                showTime: true,
                showGit: true,
                background: ""
            },
            {
                command: "su",
                output: "Password: *****************",
                prompt: "$",
                promptError: true,
                showTime: false,
                showGit: true,
                background: ""
            },
            {
                command: "",
                prompt: "#",
                showTime: false,
                showGit: true,
                background: ""
            }
        ]
    });

    const maximaPromptBlocks = ({ isRoot = false, isError = false, showTime = false } = {}) => [{
        alignment: "left",
        segments: [
            { text: "  ", background: "theme.white", foreground: "theme.black", leading_powerline_symbol: "\uE0B2", powerline_symbol: "\uE0B0", style: "powerline" },
            { text: " dev@potato-pc ", background: "theme.blue", foreground: "theme.black", powerline_symbol: "\uE0B0", style: "powerline" },
            { text: " ~/projects/download-more-ram ", background: "theme.cyan", foreground: "theme.black", powerline_symbol: "\uE0B0", style: "powerline" },
            ...(showTime ? [{ text: " \uF017 1.02s ", background: "theme.lightblue", foreground: "theme.black", powerline_symbol: "\uE0B0", style: "powerline" }] : []),
            { text: " \uE725 main ", background: "theme.green", foreground: "theme.black", powerline_symbol: "\uE0B0", style: "powerline" },
            { text: ` ${isRoot ? "#" : "$"} `, background: isRoot ? "theme.yellow" : isError ? "theme.red" : "theme.white", foreground: "theme.black", powerline_symbol: "\uE0B0", style: "powerline" }
        ]
    }];

    createTerminalPreview("terminal-maxima", {
        blocks: maximaPromptBlocks(),
        hooks: {
            onComplete: preview => preview.classList.add("maxima-preview")
        },
        steps: [
            { blocks: maximaPromptBlocks(), command: "sleep 1" },
            { blocks: maximaPromptBlocks({ showTime: true }), command: "touch grass", output: "touch grass : Command not found", outputForeground: "theme.error" },
            { blocks: maximaPromptBlocks({ isError: true }), command: "su", output: "Password: *****************" },
            { blocks: maximaPromptBlocks({ isRoot: true }), command: "" }
        ]
    });

    const bubblyPromptBlocks = ({ isRoot = false, isError = false } = {}) => [{
        alignment: "left",
        segments: [
            ...(isRoot ? [{ text: "\uF0E7", background: "p:yellow", foreground: "p:text", style: "pill" }] : []),
            ...(isRoot ? [{ text: " \u276f ", foreground: "p:white" }] : []),
            { text: "~/projects/download-more-ram", background: "p:cyan", foreground: "p:text", style: "pill" },
            { text: " \u276f ", foreground: "p:white" },
            { text: "\uE725 main", background: "p:green", foreground: "p:text", style: "pill" },
            { text: " \u276f", foreground: isError ? "p:red" : "p:white" }
        ]
    }];

    createTerminalPreview("terminal-bubbly", {
        palette: {
            cyan: "cyan",
            green: "green",
            yellow: "yellow",
            red: "red",
            text: "black",
            white: "white"
        },
        blocks: bubblyPromptBlocks(),
        steps: [
            { blocks: bubblyPromptBlocks(), command: "sleep 1" },
            { blocks: bubblyPromptBlocks(), command: "touch grass", output: "touch grass : Command not found", outputForeground: "theme.error" },
            { blocks: bubblyPromptBlocks({ isError: true }), command: "su", output: "Password: *****************" },
            { blocks: bubblyPromptBlocks({ isRoot: true }), command: "" }
        ]
    });

}

function initThemeDropdownAnimations() {

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dropdowns = document.querySelectorAll(".theme-dropdown");

    dropdowns.forEach(dropdown => {
        const summary = dropdown.querySelector(":scope > summary");
        if (!summary) return;

        summary.addEventListener("click", event => {
            event.preventDefault();

            if (reduceMotion) {
                dropdown.open = !dropdown.open;
                dropdown.style.height = "";
                return;
            }

            if (dropdown.classList.contains("is-animating")) return;
            dropdown.classList.add("is-animating");

            if (dropdown.open) {
                const startHeight = dropdown.scrollHeight;
                const summaryHeight = summary.offsetHeight;
                dropdown.style.height = `${startHeight}px`;
                dropdown.offsetHeight;

                requestAnimationFrame(() => {
                    dropdown.style.height = `${summaryHeight}px`;

                    window.setTimeout(() => {
                        dropdown.open = false;
                        dropdown.style.height = "";
                        dropdown.classList.remove("is-animating");
                    }, 280);
                });
            } else {
                dropdown.open = true;
                dropdown.style.height = `${summary.offsetHeight}px`;
                dropdown.offsetHeight;

                const endHeight = dropdown.scrollHeight;

                requestAnimationFrame(() => {
                    dropdown.style.height = `${endHeight}px`;

                    window.setTimeout(() => {
                        dropdown.style.height = "";
                        dropdown.classList.remove("is-animating");
                    }, 280);
                });
            }
        });
    });

}

// ======================================
// Page Init
// ======================================

function initOhMyPoshPage() {

    if (!document.querySelector(".omp-page")) return;

    loadTerminalPreviews();
    initThemeDropdownAnimations();

}

document.addEventListener("DOMContentLoaded", initOhMyPoshPage);

if (document.readyState !== "loading") {
    initOhMyPoshPage();
}
