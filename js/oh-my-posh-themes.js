// ======================================
// Chill-Astro Software
// oh-my-posh-themes.js
// ======================================

// ======================================
// Terminal Previews
// ======================================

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

const minimaThemeJson = JSON.stringify(minimaThemeConfig, null, 2);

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
        status.textContent = "";
        dialog.hidden = false;
        requestAnimationFrame(() => {
            dialog.classList.add("is-open");
            dialog.querySelector(".minima-code-editor")?.focus();
        });
    });
    const closeCode = () => {
        dialog.classList.remove("is-open");
        dialog.hidden = true;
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

}

// ======================================
// Page Init
// ======================================

function initOhMyPoshPage() {

    if (!document.querySelector(".omp-page")) return;

    loadTerminalPreviews();
    initMinimaCodeDialog();

}

document.addEventListener("DOMContentLoaded", initOhMyPoshPage);

if (document.readyState !== "loading") {
    initOhMyPoshPage();
}
