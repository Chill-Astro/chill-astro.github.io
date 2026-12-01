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

const bubbyThemeConfig = {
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

const bubbyThemeJson = JSON.stringify(bubbyThemeConfig, null, 2);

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

    const bubbyDialog = document.getElementById("bubby-code-dialog");
    if (!bubbyDialog) return;
    const bubbyLines = bubbyDialog.querySelector("[data-bubby-code-lines]");
    const bubbyStatus = bubbyDialog.querySelector("[data-bubby-code-status]");
    bubbyThemeJson.split("\n").forEach((line, index) => {
        const row = document.createElement("div");
        row.className = "minima-code-line";
        const number = document.createElement("span");
        number.className = "minima-code-number";
        number.textContent = String(index + 1);
        const content = document.createElement("code");
        content.className = "minima-code-content";
        highlightJsonLine(line, content);
        row.append(number, content);
        bubbyLines.append(row);
    });
    const bubbyOpener = document.querySelector("[data-open-bubby-code]");
    const closeBubby = () => {
        bubbyDialog.classList.remove("is-open");
        bubbyDialog.hidden = true;
        bubbyOpener?.focus();
    };
    bubbyOpener?.addEventListener("click", () => {
        bubbyStatus.textContent = "";
        bubbyDialog.hidden = false;
        requestAnimationFrame(() => {
            bubbyDialog.classList.add("is-open");
            bubbyDialog.querySelector(".minima-code-editor")?.focus();
        });
    });
    bubbyDialog.querySelector("[data-close-bubby-code]")?.addEventListener("click", closeBubby);
    bubbyDialog.addEventListener("click", event => {
        if (event.target === bubbyDialog) closeBubby();
    });
    bubbyDialog.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            event.preventDefault();
            closeBubby();
        }
    });
    bubbyDialog.querySelector("[data-copy-bubby-code]")?.addEventListener("click", async () => {
        try {
            await navigator.clipboard.writeText(bubbyThemeJson);
            bubbyStatus.textContent = "Copied to clipboard";
        } catch {
            bubbyStatus.textContent = "Copy failed. Select the code and copy it manually.";
        }
    });
    bubbyDialog.querySelector("[data-download-bubby-code]")?.addEventListener("click", () => {
        const url = URL.createObjectURL(new Blob([bubbyThemeJson], { type: "application/json" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "Bubby.omp.json";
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

    const bubbyPromptBlocks = ({ isRoot = false, isError = false } = {}) => [{
        alignment: "left",
        segments: [
            ...(isRoot ? [{ text: "\uF0E7", background: "p:yellow", foreground: "p:text", style: "pill" }] : []),
            ...(isRoot ? [{ text: " \u276f ", foreground: "p:white" }] : []),
            { text: "~\\Chill-Astro\\chill-astro.github.io", background: "p:cyan", foreground: "p:text", style: "pill" },
            { text: " \u276f ", foreground: "p:white" },
            { text: "\uE725 main", background: "p:green", foreground: "p:text", style: "pill" },
            { text: " \u276f", foreground: isError ? "p:red" : "p:white" }
        ]
    }];

    createTerminalPreview("terminal-bubby", {
        palette: {
            cyan: "cyan",
            green: "green",
            yellow: "yellow",
            red: "red",
            text: "black",
            white: "white"
        },
        blocks: bubbyPromptBlocks(),
        steps: [
            { blocks: bubbyPromptBlocks(), command: "touch grass", output: "touch grass : Command not found", outputForeground: "theme.error" },
            { blocks: bubbyPromptBlocks({ isError: true }), command: "su", output: "Password: ****************" },
            { blocks: bubbyPromptBlocks({ isRoot: true }), command: "" }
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
