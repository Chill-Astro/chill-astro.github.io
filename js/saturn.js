(() => {
    const frame = document.querySelector(".saturn-frame");
    const backCanvas = frame?.querySelector(".saturn-canvas--back");
    const frontCanvas = frame?.querySelector(".saturn-canvas--front");
    if (!(backCanvas instanceof HTMLCanvasElement) || !(frontCanvas instanceof HTMLCanvasElement)) return;

    const backContext = backCanvas.getContext("2d");
    const frontContext = frontCanvas.getContext("2d");
    if (!backContext || !frontContext) {
        console.error("Could not initialize the profile orbit canvas.");
        return;
    }
    const backStaticCanvas = document.createElement("canvas");
    const frontStaticCanvas = document.createElement("canvas");
    const backStaticContext = backStaticCanvas.getContext("2d");
    const frontStaticContext = frontStaticCanvas.getContext("2d");
    if (!backStaticContext || !frontStaticContext) return;

    const reducedMotionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const j2000Start = Date.UTC(2000, 0, 1, 12);
    const millisecondsPerDay = 86400000;
    const twoPi = Math.PI * 2;
    const radiansPerDegree = Math.PI / 180;
    const viewInclination = Math.acos(0.36);
    const viewInclinationCos = Math.cos(viewInclination);
    const viewInclinationSin = Math.sin(viewInclination);
    const rotationCos = Math.cos(-0.22);
    const rotationSin = Math.sin(-0.22);
    const fastestDisplayOrbitSeconds = 6;
    const slowestDisplayOrbitSeconds = 60;
    const minimumFrameInterval = 1000 / 30;
    let width = 0;
    let height = 0;
    let profileRadius = 0;
    let logarithmicMoonDistanceRange = 0;
    let animationFrame = 0;
    let lastDrawTimestamp = 0;
    let frameInView = true;
    let moons = [];
    let minimumMoonDistance = 0;
    let maximumMoonDistance = 0;
    let minimumOrbitalPeriod = 0;
    let maximumOrbitalPeriod = 0;
    let simulationStartDay = 0;
    let simulationStartTimestamp = 0;
    let simulationAllowed = window.siteSettings?.saturn === true;

    function createRandom(seed) {
        let value = seed;
        return () => {
            value = (value * 1664525 + 1013904223) % 4294967296;
            return value / 4294967296;
        };
    }

    const random = createRandom(150);

    const stars = Array.from({ length: 42 }, () => ({
        x: random(),
        y: random(),
        alpha: 0.12 + random() * 0.36,
        radius: 0.35 + random() * 0.55
    }));

    function strokeRing(context, radius, start, end, color, lineWidth) {
        context.beginPath();
        context.arc(0, 0, radius, start, end);
        context.strokeStyle = color;
        context.lineWidth = lineWidth;
        context.stroke();
    }

    function drawRings(context, centerX, centerY, profileRadius, front) {
        const start = front ? 0 : Math.PI;
        const end = front ? Math.PI : Math.PI * 2;
        context.save();
        context.translate(centerX, centerY);
        context.rotate(-0.22);
        context.scale(1, 0.36);

        strokeRing(context, profileRadius * 1.36, start, end, "rgba(132, 140, 153, 0.28)", profileRadius * 0.11);
        strokeRing(context, profileRadius * 1.43, start, end, "rgba(220, 224, 232, 0.34)", profileRadius * 0.065);
        strokeRing(context, profileRadius * 1.48, start, end, "rgba(245, 247, 250, 0.7)", Math.max(profileRadius * 0.014, 0.8));
        strokeRing(context, profileRadius * 1.55, start, end, "rgba(48, 52, 60, 0.78)", Math.max(profileRadius * 0.032, 1.2));
        strokeRing(context, profileRadius * 1.62, start, end, "rgba(199, 205, 215, 0.36)", profileRadius * 0.075);
        strokeRing(context, profileRadius * 1.7, start, end, "rgba(242, 244, 248, 0.68)", Math.max(profileRadius * 0.012, 0.7));

        for (let index = 0; index < 9; index++) {
            const radius = profileRadius * (1.32 + index * 0.038);
            strokeRing(
                context,
                radius,
                start,
                end,
                `rgba(230, 234, 241, ${0.08 + index % 3 * 0.035})`,
                Math.max(profileRadius * 0.008, 0.45)
            );
        }
        context.restore();
    }

    function getOrbitRadius(distanceKm) {
        const fraction = Math.log(Math.max(distanceKm, minimumMoonDistance) / minimumMoonDistance) /
            logarithmicMoonDistanceRange;
        return profileRadius * (1.12 + fraction * 0.66);
    }

    function getMoonPosition(moon, simulationDay, animationSeconds, position) {
        let meanAnomaly = moon.meanAnomalyAtEpoch +
            twoPi * simulationDay / moon.periodDays +
            twoPi * animationSeconds / moon.visualPeriodSeconds;
        meanAnomaly = ((meanAnomaly + Math.PI) % twoPi + twoPi) % twoPi - Math.PI;
        let eccentricAnomaly = moon.e < 0.8 ? meanAnomaly : Math.PI;
        for (let iteration = 0; iteration < 8; iteration++) {
            const correction = (eccentricAnomaly - moon.e * Math.sin(eccentricAnomaly) - meanAnomaly) /
                (1 - moon.e * Math.cos(eccentricAnomaly));
            eccentricAnomaly -= correction;
            if (Math.abs(correction) < 1e-8) break;
        }

        const orbitalX = moon.aKm * (Math.cos(eccentricAnomaly) - moon.e);
        const orbitalY = moon.aKm * moon.eccentricityFactor * Math.sin(eccentricAnomaly);
        const xPerifocal = orbitalX * moon.cosArgument - orbitalY * moon.sinArgument;
        const yPerifocal = orbitalX * moon.sinArgument + orbitalY * moon.cosArgument;
        const x = xPerifocal * moon.cosNode - yPerifocal * moon.cosInclination * moon.sinNode;
        const y = xPerifocal * moon.sinNode + yPerifocal * moon.cosInclination * moon.cosNode;
        const z = yPerifocal * moon.sinInclination;
        const distance = Math.hypot(x, y, z);
        const scale = getOrbitRadius(distance) / distance;
        const scaledX = x * scale;
        const scaledY = y * scale;
        const scaledZ = z * scale;
        const rotatedY = scaledX * rotationSin + scaledY * rotationCos;

        position.x = scaledX * rotationCos - scaledY * rotationSin;
        position.y = rotatedY * viewInclinationCos - scaledZ * viewInclinationSin;
        position.depth = rotatedY * viewInclinationSin + scaledZ * viewInclinationCos;
    }

    function drawStaticLayer(context, front) {
        context.clearRect(0, 0, width, height);
        if (!front) {
            for (const star of stars) {
                context.beginPath();
                context.arc(star.x * width, star.y * height, star.radius, 0, Math.PI * 2);
                context.fillStyle = `rgba(220, 225, 233, ${star.alpha})`;
                context.fill();
            }
        }

        const centerX = width / 2;
        const centerY = height / 2;
        drawRings(context, centerX, centerY, profileRadius, front);
    }

    function drawLayer(context, staticCanvas, front) {
        context.clearRect(0, 0, width, height);
        context.drawImage(staticCanvas, 0, 0, width, height);
        const centerX = width / 2;
        const centerY = height / 2;
        let titanX = 0;
        let titanY = 0;
        let hasTitan = false;

        context.beginPath();
        for (const moon of moons) {
            const { position } = moon;
            if ((position.depth >= 0) !== front) continue;
            const x = centerX + position.x;
            const y = centerY + position.y;
            if (moon.name === "Titan") {
                titanX = x;
                titanY = y;
                hasTitan = true;
                continue;
            }
            const radius = 0.9 + Math.min(moon.e, 0.5) * 0.7;
            context.moveTo(x + radius, y);
            context.arc(x, y, radius, 0, twoPi);
        }
        context.fillStyle = "#bfc3ca";
        context.fill();
        if (hasTitan) {
            context.beginPath();
            context.arc(titanX, titanY, 4.8, 0, twoPi);
            context.fillStyle = "#d88b43";
            context.fill();
        }
    }

    function drawFrame(simulationDay, animationSeconds = 0) {
        for (const moon of moons) {
            getMoonPosition(moon, simulationDay, animationSeconds, moon.position);
        }
        drawLayer(backContext, backStaticCanvas, false);
        drawLayer(frontContext, frontStaticCanvas, true);
    }

    function resizeCanvas() {
        const bounds = frame.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;

        const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
        width = bounds.width;
        height = bounds.height;
        profileRadius = frame.querySelector(".logo-circle").getBoundingClientRect().width / 2;
        for (const canvas of [backCanvas, frontCanvas]) {
            canvas.width = Math.round(width * pixelRatio);
            canvas.height = Math.round(height * pixelRatio);
        }
        for (const canvas of [backStaticCanvas, frontStaticCanvas]) {
            canvas.width = Math.round(width * pixelRatio);
            canvas.height = Math.round(height * pixelRatio);
        }
        backContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        frontContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        backStaticContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        frontStaticContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        drawStaticLayer(backStaticContext, false);
        drawStaticLayer(frontStaticContext, true);
        if (moons.length) {
            const simulationDay = animationFrame ? simulationStartDay : getCurrentSimulationDay();
            const animationSeconds = animationFrame
                ? (window.performance.now() - simulationStartTimestamp) / 1000
                : 0;
            drawFrame(simulationDay, animationSeconds);
        }
    }

    function getCurrentSimulationDay() {
        return (Date.now() - j2000Start) / millisecondsPerDay;
    }

    function isStaticMode() {
        return !simulationAllowed || reducedMotionQuery.matches;
    }

    function animate(timestamp) {
        if (isStaticMode() || document.hidden || !frameInView) {
            animationFrame = 0;
            if (isStaticMode()) {
                const currentDay = getCurrentSimulationDay();
                drawFrame(currentDay);
            }
            return;
        }
        if (timestamp - lastDrawTimestamp < minimumFrameInterval) {
            animationFrame = window.requestAnimationFrame(animate);
            return;
        }
        lastDrawTimestamp = timestamp;
        const animationSeconds = (timestamp - simulationStartTimestamp) / 1000;
        drawFrame(simulationStartDay, animationSeconds);
        animationFrame = window.requestAnimationFrame(animate);
    }

    function updateMotion() {
        if (animationFrame) {
            window.cancelAnimationFrame(animationFrame);
            animationFrame = 0;
        }
        if (window.siteSettings?.lite) return;
        if (isStaticMode()) {
            const currentDay = getCurrentSimulationDay();
            drawFrame(currentDay);
        } else if (!document.hidden && frameInView) {
            simulationStartDay = getCurrentSimulationDay();
            simulationStartTimestamp = window.performance.now();
            lastDrawTimestamp = 0;
            animationFrame = window.requestAnimationFrame(animate);
        }
    }

    function updateAllowedState(event) {
        const nextAllowed = event.detail?.saturn === true;
        if (nextAllowed === simulationAllowed) return;
        simulationAllowed = nextAllowed;
        updateMotion();
    }

    async function initialize() {
        const response = await fetch("/assets/data/saturn-moons.json");
        if (!response.ok) throw new Error(`JPL moon data request failed: ${response.status}`);
        const data = await response.json();
        if (!Array.isArray(data.moons) || data.moons.length !== data.moonCount ||
            data.moonCount !== 292 ||
            !data.moons.some((moon) => moon.name === "Titan")) {
            throw new Error("The local JPL moon data must contain all 292 records including Titan.");
        }
        const saturnGm = data.saturnGmKm3S2;
        const sourceMoons = data.moons;
        minimumMoonDistance = Math.min(...sourceMoons.map((moon) => moon.aKm * (1 - moon.e)));
        maximumMoonDistance = Math.max(...sourceMoons.map((moon) => moon.aKm * (1 + moon.e)));
        const orbitalPeriods = sourceMoons.map(
            (moon) => 2 * Math.PI * Math.sqrt(moon.aKm ** 3 / saturnGm) / 86400
        );
        minimumOrbitalPeriod = Math.min(...orbitalPeriods);
        maximumOrbitalPeriod = Math.max(...orbitalPeriods);
        logarithmicMoonDistanceRange = Math.log(maximumMoonDistance / minimumMoonDistance);
        const logarithmicOrbitalPeriodRange = Math.log(maximumOrbitalPeriod / minimumOrbitalPeriod);
        moons = sourceMoons.map((moon, index) => {
            const periodDays = orbitalPeriods[index];
            const periodProgress = Math.log(periodDays / minimumOrbitalPeriod) / logarithmicOrbitalPeriodRange;
            const argument = moon.argDeg * radiansPerDegree;
            const inclination = moon.iDeg * radiansPerDegree;
            const node = moon.nodeDeg * radiansPerDegree;
            return {
                ...moon,
                periodDays,
                visualPeriodSeconds: fastestDisplayOrbitSeconds +
                    periodProgress * (slowestDisplayOrbitSeconds - fastestDisplayOrbitSeconds),
                meanAnomalyAtEpoch: moon.meanDeg * radiansPerDegree - twoPi * moon.epochDays / periodDays,
                eccentricityFactor: Math.sqrt(1 - moon.e ** 2),
                cosArgument: Math.cos(argument),
                sinArgument: Math.sin(argument),
                cosInclination: Math.cos(inclination),
                sinInclination: Math.sin(inclination),
                cosNode: Math.cos(node),
                sinNode: Math.sin(node),
                position: { x: 0, y: 0, depth: 0 }
            };
        });

        window.addEventListener("resize", resizeCanvas);
        document.addEventListener("visibilitychange", updateMotion);
        document.addEventListener("site-settings-change", updateAllowedState);
        if ("IntersectionObserver" in window) {
            const visibilityObserver = new IntersectionObserver(([entry]) => {
                frameInView = entry.isIntersecting;
                updateMotion();
            });
            visibilityObserver.observe(frame);
        }
        reducedMotionQuery.addEventListener("change", updateMotion);
        resizeCanvas();
        updateMotion();
    }

    initialize().catch((error) => console.error("Failed to initialize the Saturn moon simulation:", error));
})();
