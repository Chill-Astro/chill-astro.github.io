(() => {
    const versionLabels = [...document.querySelectorAll("[data-repo-version]")];

    const loadVersions = async () => {
        try {
            const response = await fetch("../assets/data/repo-data.json");
            if (!response.ok) throw new Error("Version data unavailable");
            const repositories = await response.json();

            versionLabels.forEach(label => {
                const rawVersion = repositories[label.dataset.repoVersion]?.tag;
                const version = typeof rawVersion === "string" && rawVersion.trim().toLowerCase() !== "none"
                    ? rawVersion.trim()
                    : "";
                label.textContent = version;
                label.hidden = !version;
            });
        } catch (_) {
            versionLabels.forEach(label => { label.textContent = "Unavailable"; });
        }
    };

    loadVersions();
})();
