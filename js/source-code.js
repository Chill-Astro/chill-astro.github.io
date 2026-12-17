(() => {
    const repository = "Chill-Astro/chill-astro.github.io";
    const apiRoot = `https://api.github.com/repos/${repository}/contents`;
    const directoryBase = new URL("/src/", location.origin);
    const list = document.getElementById("directory-list");
    const breadcrumbs = document.getElementById("directory-breadcrumbs");
    const status = document.getElementById("directory-status");
    const search = document.getElementById("directory-search");
    const count = document.getElementById("directory-count");
    const isLocalHost = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(location.hostname);
    let currentEntries = [];
    let activePreviewUrl = "";
    let activePreviewName = "";
    let activePreviewText = null;
    let previewRequest = 0;
    let previousPreviewOpener = null;
    let previewCloseTimer = 0;

    const previewLayer = document.createElement("div");
    previewLayer.className = "source-code-preview-layer";
    previewLayer.hidden = true;
    previewLayer.innerHTML = `
        <section class="source-code-preview-dialog" role="dialog" aria-modal="true" aria-labelledby="source-code-preview-title" tabindex="-1">
            <header class="source-code-preview-header">
                <div>
                    <h2 id="source-code-preview-title"></h2>
                    <p>File preview</p>
                </div>
                <button class="source-code-preview-close" type="button" aria-label="Close file preview">✕</button>
            </header>
            <div class="source-code-preview-editor" tabindex="0" role="region" aria-label="File contents"></div>
            <footer class="source-code-preview-footer">
                <span class="source-code-preview-status" role="status" aria-live="polite"></span>
                <div class="source-code-preview-actions">
                    <button class="github-btn" type="button" data-preview-copy disabled>
                        <svg class="source-code-preview-action-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"></rect><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"></path></svg>
                        <span>Copy</span>
                    </button>
                    <button class="github-btn" type="button" data-preview-download>
                        <svg class="source-code-preview-action-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 19v2h16v-2"></path></svg>
                        <span>Download</span>
                    </button>
                </div>
            </footer>
        </section>`;
    document.body.append(previewLayer);

    const previewDialog = previewLayer.querySelector(".source-code-preview-dialog");
    const previewTitle = previewLayer.querySelector("#source-code-preview-title");
    const previewEditor = previewLayer.querySelector(".source-code-preview-editor");
    const previewStatus = previewLayer.querySelector(".source-code-preview-status");
    const previewCopyButton = previewLayer.querySelector("[data-preview-copy]");
    const previewDownloadButton = previewLayer.querySelector("[data-preview-download]");

    function highlightJsonLine(line, element) {
        const pattern = /("(?:\\.|[^"\\])*"(?=\s*:)|"(?:\\.|[^"\\])*"|-?\b\d+(?:\.\d+)?\b|\b(?:true|false|null)\b|[{}\[\],:])/g;
        let cursor = 0;
        for (const match of line.matchAll(pattern)) {
            const index = match.index;
            if (index > cursor) element.append(document.createTextNode(line.slice(cursor, index)));
            const token = match[0];
            const span = document.createElement("span");
            if (token.startsWith('"')) {
                span.className = /^\s*:/.test(line.slice(index + token.length))
                    ? "source-code-preview-key"
                    : "source-code-preview-string";
            } else if (/^-?\d/.test(token)) {
                span.className = "source-code-preview-token-number";
            } else if (/^(true|false|null)$/.test(token)) {
                span.className = "source-code-preview-literal";
            } else {
                span.className = "source-code-preview-punctuation";
            }
            span.textContent = token;
            element.append(span);
            cursor = index + token.length;
        }
        if (cursor < line.length) element.append(document.createTextNode(line.slice(cursor)));
        if (!line) element.append(document.createTextNode(" "));
    }

    function renderTextPreview(text, extension) {
        const lines = document.createElement("div");
        lines.className = "source-code-preview-lines";
        text.split("\n").forEach((rawLine, index) => {
            const line = rawLine.replace(/\r$/, "");
            const row = document.createElement("div");
            row.className = "source-code-preview-line";
            const number = document.createElement("span");
            number.className = "source-code-preview-number";
            number.textContent = String(index + 1);
            const code = document.createElement("code");
            code.className = "source-code-preview-content";
            if (extension === "json" || extension === "jsonc" || extension === "lamina") {
                highlightJsonLine(line, code);
            } else {
                code.textContent = line || " ";
            }
            row.append(number, code);
            lines.append(row);
        });
        previewEditor.replaceChildren(lines);
    }

    function closeFilePreview() {
        const wasOpen = previewLayer.classList.contains("is-open");
        previewRequest++;
        previewLayer.classList.remove("is-open");
        if (wasOpen) window.playUiSound?.("dialogClose");
        window.clearTimeout(previewCloseTimer);
        previewCloseTimer = window.setTimeout(() => {
            previewLayer.hidden = true;
        }, 240);
        activePreviewText = null;
        previousPreviewOpener?.focus();
    }

    async function openFilePreview(url, name, opener) {
        let fileUrl;
        try {
            fileUrl = new URL(url, location.origin);
        } catch {
            previewStatus.textContent = "This file has an invalid preview URL.";
            return;
        }
        if (fileUrl.origin !== location.origin) {
            previewStatus.textContent = "Only files hosted on this site can be previewed.";
            return;
        }

        const request = ++previewRequest;
        const wasOpen = previewLayer.classList.contains("is-open");
        const extension = name.includes(".") ? name.split(".").pop().toLowerCase() : name.toLowerCase();
        const imageTypes = new Set(["avif", "bmp", "gif", "jpeg", "jpg", "png", "svg", "webp"]);
        const videoTypes = new Set(["m4v", "mov", "mp4", "ogv", "webm"]);
        const audioTypes = new Set(["aac", "flac", "m4a", "mp3", "oga", "ogg", "wav"]);
        const textTypes = new Set([
            "bash", "bat", "c", "cc", "cfg", "conf", "cpp", "cs", "css", "csv", "cxx", "go", "h", "hpp", "lamina",
            "html", "htm", "ini", "java", "js", "json", "jsonc", "jsx", "log", "md", "mjs", "py",
            "ps1", "psm1", "sh", "sql", "svg", "toml", "ts", "tsx", "txt", "xml", "yaml", "yml",
            "webmanifest", "nojekyll", "gitignore", "license", "dockerfile", "makefile"
        ]);

        activePreviewUrl = fileUrl.href;
        activePreviewName = name;
        activePreviewText = null;
        previousPreviewOpener = opener;
        previewTitle.textContent = name;
        previewEditor.replaceChildren();
        previewStatus.textContent = "Loading preview…";
        previewCopyButton.disabled = true;
        window.clearTimeout(previewCloseTimer);
        previewLayer.hidden = false;
        previewLayer.classList.remove("is-open");
        if (!wasOpen) window.playUiSound?.("dialogOpen");
        void previewLayer.offsetWidth;
        requestAnimationFrame(() => {
            previewLayer.classList.add("is-open");
            previewDialog.focus();
        });

        if (imageTypes.has(extension)) {
            const image = document.createElement("img");
            image.className = "source-code-preview-media";
            image.src = activePreviewUrl;
            image.alt = name;
            image.addEventListener("error", () => {
                if (request === previewRequest) previewStatus.textContent = "Unable to load this image preview.";
            }, { once: true });
            previewEditor.replaceChildren(image);
            previewStatus.textContent = "";
            return;
        }
        if (videoTypes.has(extension) || audioTypes.has(extension)) {
            const media = document.createElement(videoTypes.has(extension) ? "video" : "audio");
            media.className = "source-code-preview-media";
            media.src = activePreviewUrl;
            media.controls = true;
            media.addEventListener("error", () => {
                if (request === previewRequest) previewStatus.textContent = "Unable to play this media file.";
            }, { once: true });
            previewEditor.replaceChildren(media);
            previewStatus.textContent = "";
            return;
        }
        if (extension === "pdf") {
            const frame = document.createElement("iframe");
            frame.className = "source-code-preview-document";
            frame.title = name;
            frame.src = activePreviewUrl;
            previewEditor.replaceChildren(frame);
            previewStatus.textContent = "";
            return;
        }
        if (!textTypes.has(extension)) {
            previewStatus.textContent = "Preview isn't available for this file type. Use Download to open it.";
            return;
        }

        try {
            const response = await fetch(activePreviewUrl);
            if (!response.ok) throw new Error(`The server returned ${response.status}.`);
            const text = await response.text();
            if (request !== previewRequest) return;
            activePreviewText = text;
            renderTextPreview(text, extension);
            previewCopyButton.disabled = false;
            previewStatus.textContent = "";
        } catch (error) {
            if (request === previewRequest) {
                previewStatus.textContent = `Unable to preview this file. ${error.message}`;
            }
        }
    }

    function copyPreviewText() {
        if (activePreviewText === null) return;
        navigator.clipboard.writeText(activePreviewText).then(() => {
            previewStatus.textContent = "Copied to clipboard.";
        }).catch(error => {
            previewStatus.textContent = `Unable to copy this file. ${error.message}`;
        });
    }

    const previewCloseButton = previewLayer.querySelector(".source-code-preview-close");
    previewCloseButton.textContent = "\u2715";
    previewCloseButton.addEventListener("click", closeFilePreview);
    previewLayer.addEventListener("click", event => {
        if (event.target === previewLayer) closeFilePreview();
    });
    previewDialog.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            event.preventDefault();
            closeFilePreview();
        }
    });
    previewCopyButton.addEventListener("click", copyPreviewText);
    previewDownloadButton.addEventListener("click", () => {
        if (!activePreviewUrl) return;
        const link = document.createElement("a");
        link.href = activePreviewUrl;
        link.download = activePreviewName;
        link.click();
    });
    document.addEventListener("click", event => {
        const button = event.target.closest("[data-file-preview-url]");
        if (!button) return;
        event.preventDefault();
        openFilePreview(button.dataset.filePreviewUrl, button.dataset.filePreviewName || "File", button);
    });

    function getPath() {
        const route = location.pathname.slice(directoryBase.pathname.length).replace(/\/+$/, "");
        const query = new URLSearchParams(location.search);
        let path = "";
        try {
            path = route
                ? route.split("/").map(decodeURIComponent).join("/")
                : query.get("path") || "";
            path = path.replace(/^\/+/, "");
        } catch {
            throw new Error("Invalid directory path.");
        }
        if (path.startsWith("/") || path.includes("\\") ||
            path.split("/").some(part => part === "." || part === ".." || !part && path)) {
            throw new Error("Invalid directory path.");
        }
        if (query.has("path")) history.replaceState({}, "", directoryUrl(path).href);
        return path;
    }

    function directoryUrl(path) {
        const url = new URL(directoryBase);
        const readablePath = `/${path.split("/").map(encodeURIComponent).join("/")}`;
        url.search = `?path=${readablePath}`;
        return url;
    }

    function renderBreadcrumbs(path) {
        breadcrumbs.replaceChildren();
        const parts = path ? path.split("/") : [];
        const root = document.createElement("a");
        root.href = directoryUrl("").href;
        root.dataset.directoryPath = "";
        root.textContent = "chill-astro.github.io";
        breadcrumbs.append(root);

        let accumulatedPath = "";
        for (const part of parts) {
            const divider = document.createElement("span");
            divider.setAttribute("aria-hidden", "true");
            divider.textContent = "/";
            breadcrumbs.append(divider);
            accumulatedPath = accumulatedPath ? `${accumulatedPath}/${part}` : part;
            const link = document.createElement("a");
            link.href = directoryUrl(accumulatedPath).href;
            link.dataset.directoryPath = accumulatedPath;
            link.textContent = part;
            if (accumulatedPath === path) link.setAttribute("aria-current", "page");
            breadcrumbs.append(link);
        }
    }

    function formatSize(size) {
        if (!Number.isFinite(size) || size < 0) return "";
        if (size < 1024) return `${size} B`;
        if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
        return `${(size / (1024 * 1024)).toFixed(1)} MB`;
    }

    async function loadLocalListing(encodedPath) {
        const listingUrl = new URL(encodedPath ? `/${encodedPath}/` : "/", location.origin);
        const response = await fetch(listingUrl);
        if (!response.ok) throw new Error(`Local directory listing returned ${response.status}.`);

        const document = new DOMParser().parseFromString(await response.text(), "text/html");
        if (!document.title.startsWith("Directory listing for ")) {
            throw new Error("The local server did not provide a directory listing.");
        }

        const parentSegments = getPath().split("/").filter(Boolean);
        return Array.from(document.querySelectorAll("a[href]"))
            .flatMap(link => {
                const url = new URL(link.getAttribute("href"), listingUrl);
                if (url.origin !== location.origin) return [];

                const prefix = `${listingUrl.pathname.replace(/\/+$/, "")}/`;
                if (!url.pathname.startsWith(prefix)) return [];

                const path = url.pathname.slice(prefix.length).replace(/\/+$/, "");
                if (!path || path.split("/").some(part => part === "." || part === "..")) return [];

                const segments = path.split("/").map(segment => {
                    try {
                        return decodeURIComponent(segment);
                    } catch {
                        return "";
                    }
                });
                if (segments.some(segment => !segment)) return [];

                return [{
                    name: segments[segments.length - 1],
                    path: [...parentSegments, ...segments].join("/"),
                    type: url.pathname.endsWith("/") ? "dir" : "file"
                }];
            });
    }

    async function loadApiListing(encodedPath) {
        const response = await fetch(`${apiRoot}${encodedPath ? `/${encodedPath}` : ""}`, {
            headers: { Accept: "application/vnd.github+json" }
        });
        if (!response.ok) {
            const detail = await response.json().catch(() => null);
            throw new Error(detail?.message || `GitHub returned ${response.status}.`);
        }
        const entries = await response.json();
        if (!Array.isArray(entries)) throw new Error("GitHub did not return a directory listing.");
        return entries;
    }

    function makeIcon(isDirectory) {
        const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        icon.classList.add("directory-entry-icon");
        icon.setAttribute("viewBox", "0 0 24 24");
        icon.setAttribute("aria-hidden", "true");
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("fill", "none");
        path.setAttribute("stroke", "currentColor");
        path.setAttribute("stroke-width", "1.7");
        path.setAttribute("stroke-linejoin", "round");
        path.setAttribute("d", isDirectory
            ? "M3 6.5A1.5 1.5 0 0 1 4.5 5H10l2 2h7.5A1.5 1.5 0 0 1 21 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z"
            : "M6 3.5h8l4 4v13H6z M14 3.5v4h4 M8.5 12h7 M8.5 15h7");
        icon.append(path);
        return icon;
    }

    function buildEntry(entry) {
        const isDirectory = entry.type === "dir";
        const item = document.createElement("li");
        item.className = "directory-entry";
        item.dataset.name = entry.name.toLowerCase();
        item.append(makeIcon(isDirectory));

        const link = document.createElement("a");
        link.className = "directory-entry-link";
        link.textContent = entry.name;
        let previewButton = null;
        if (isDirectory) {
            link.href = directoryUrl(entry.path).href;
            link.dataset.directoryPath = entry.path;
        } else {
            const filePath = entry.path.split("/").map(encodeURIComponent).join("/");
            link.href = new URL(`/${filePath}`, location.origin).href;
            link.download = entry.name;
            previewButton = document.createElement("button");
            previewButton.type = "button";
            previewButton.className = "directory-preview-button github-btn";
            previewButton.textContent = "Preview";
            previewButton.setAttribute("aria-label", `Preview ${entry.name}`);
            previewButton.dataset.filePreviewUrl = link.href;
            previewButton.dataset.filePreviewName = entry.name;
        }
        const meta = document.createElement("span");
        meta.className = "directory-entry-meta";
        meta.textContent = isDirectory ? "Directory" : formatSize(entry.size);
        item.append(link, meta);
        if (previewButton) item.append(previewButton);
        return item;
    }

    function applyFilter() {
        const query = search.value.trim().toLowerCase();
        let visibleCount = 0;
        for (const item of list.children) {
            item.hidden = !item.dataset.name.includes(query);
            if (!item.hidden) visibleCount++;
        }
        count.textContent = query ? `${visibleCount} shown` : `${currentEntries.length} items`;
        if (currentEntries.length && !visibleCount) {
            status.textContent = "No files or directories match your search.";
        } else if (status.dataset.loaded === "true") {
            status.textContent = "";
        }
    }

    async function loadDirectory() {
        let path;
        try {
            path = getPath();
        } catch (error) {
            status.textContent = error.message;
            return;
        }

        renderBreadcrumbs(path);
        list.replaceChildren();
        search.value = "";
        count.textContent = "";
        status.dataset.loaded = "false";
        status.textContent = "Loading directory…";

        const encodedPath = path ? path.split("/").map(encodeURIComponent).join("/") : "";
        try {
            let entries;
            try {
                entries = isLocalHost && path
                    ? await loadLocalListing(encodedPath)
                    : await loadApiListing(encodedPath);
            } catch (primaryError) {
                try {
                    entries = isLocalHost && path
                        ? await loadApiListing(encodedPath)
                        : await loadLocalListing(encodedPath);
                } catch (fallbackError) {
                    throw new Error(`${primaryError.message} ${fallbackError.message}`);
                }
            }
            currentEntries = entries
                .filter(entry => entry.type === "dir" || entry.type === "file")
                .sort((a, b) => Number(b.type === "dir") - Number(a.type === "dir") ||
                    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" }));
            for (const entry of currentEntries) list.append(buildEntry(entry));
            status.dataset.loaded = "true";
            status.textContent = currentEntries.length ? "" : "This directory is empty.";
            applyFilter();
        } catch (error) {
            console.error("Could not load directory mirror:", error);
            status.dataset.loaded = "false";
            status.textContent = `Unable to load this directory. ${error.message}`;
        }
    }

    function navigateDirectory(event) {
        const link = event.target.closest("a[data-directory-path]");
        if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        history.pushState({}, "", link.href);
        loadDirectory();
    }

    if (list && breadcrumbs && status && search && count) {
        search.addEventListener("input", applyFilter);
        list.addEventListener("click", navigateDirectory);
        breadcrumbs.addEventListener("click", navigateDirectory);
        window.addEventListener("popstate", loadDirectory);
        loadDirectory();
    }
})();
