(() => {
    "use strict";

    const game = document.querySelector("#game");
    const portfolio = document.querySelector("#portfolio");
    const dialog = document.querySelector("#quest-dialog");
    const canvas = game.querySelector("[data-canvas]");
    const context = canvas.getContext?.("2d");
    if (!context || typeof dialog.showModal !== "function") return;

    const lang = document.documentElement.lang === "ru" ? "ru" : "en";
    const copy = questWords[lang];
    const race = questDaily.read(location.search);
    const raceCopy = questDaily.words[lang];
    const sceneCopy = race ? { ...copy, exit: raceCopy.finish, gather: raceCopy.gate } : copy;
    const stage = game.querySelector("[data-stage]");
    const overlay = game.querySelector("[data-overlay]");
    const overlayTitle = overlay.querySelector("[data-overlay-title]");
    const overlayText = overlay.querySelector("[data-overlay-text]");
    const playButton = game.querySelector("[data-play]");
    const pauseButton = game.querySelector("[data-pause]");
    const soundButton = game.querySelector("[data-sound]");
    const resetButton = game.querySelector("[data-reset]");
    const status = game.querySelector("[data-status]");
    const chapterID = game.querySelector("[data-chapter-label]");
    const levelName = game.querySelector("[data-level-name]");
    const chapterCount = game.querySelector("[data-count]");
    const progressBar = game.querySelector("[data-progress]");
    const chapters = [...game.querySelectorAll("[data-chapter]")];
    const inventory = game.querySelector("[data-inventory]");
    const inventoryCount = game.querySelector("[data-inventory-count]");
    const gameLink = document.querySelector('[data-view="game"]');
    const dailyLink = document.querySelector('[data-view="daily"]');
    const portfolioLink = document.querySelector('[data-view="portfolio"]');
    const homeLink = document.querySelector("[data-home]");
    const languageLinks = [...document.querySelectorAll(".language-nav a")];
    const dialogBody = dialog.querySelector("[data-dialog-body]");
    const dialogContext = dialog.querySelector("[data-dialog-context]");
    const racePanel = game.querySelector("[data-race-panel]");
    const raceTimer = game.querySelector("[data-race-timer]");
    const raceCoins = game.querySelector("[data-race-coins]");
    const raceRetry = game.querySelector("[data-race-retry]");
    const skillIcons = new Map([...portfolio.querySelectorAll("[data-skill]")].map(
        node => [node.dataset.skill, node.querySelector("img")]
    ));
    const smallScreen = window.matchMedia("(max-width: 42rem)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const storageKey = "qa-quest.platformer.v1";
    const leftCodes = ["ArrowLeft", "KeyA"];
    const rightCodes = ["ArrowRight", "KeyD"];
    const jumpCodes = ["Space", "ArrowUp", "KeyW"];
    const movementCodes = new Set([...leftCodes, ...rightCodes, ...jumpCodes]);

    const keys = new Set();
    const pointers = new Map();
    let progress = readProgress();
    let index = 0;
    let run;
    let phase = "ready";
    let nextJump = false;
    let frame = 0;
    let lastTick = 0;
    let focusAfterDialog = null;
    let attempt;
    let raceClock = 0;

    function cleanProgress(value) {
        const completed = Number.isInteger(value?.completed) ?
            Math.max(0, Math.min(value.completed, questLevels.length)) : 0;
        const inventory = questLevels.map((level, chapter) => {
            const found = Array.isArray(value?.inventory?.[chapter]) ? value.inventory[chapter] : [];
            return level.pickups.map(([id]) => id).filter(id =>
                chapter < completed || (chapter === completed && found.includes(id))
            );
        });
        return { completed, inventory };
    }

    function readProgress() {
        try {
            return cleanProgress(JSON.parse(localStorage.getItem(storageKey)));
        } catch {
            return cleanProgress(null);
        }
    }

    function saveProgress() {
        try {
            localStorage.setItem(storageKey, JSON.stringify(progress));
        } catch {
            // The full game remains playable for this visit when storage is disabled.
        }
    }

    function element(tag, className, text) {
        const node = document.createElement(tag);
        if (className) node.className = className;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function button(text, className, handler) {
        const node = element("button", className, text);
        node.type = "button";
        node.addEventListener("click", handler);
        return node;
    }

    function link(text, className, href) {
        const node = element("a", className, text);
        node.href = href;
        return node;
    }

    function speak(message, kind) {
        status.textContent = message;
        status.dataset.notice = kind ?? "";
    }

    function paint() {
        if (run && !game.hidden) {
            drawQuest(context, run, sceneCopy, !reducedMotion.matches);
        }
    }

    function sizeStage() {
        canvas.width = (smallScreen.matches ? questEngine.height * 4 / 3 : questEngine.width) / questPixelSize;
        canvas.height = questEngine.height / questPixelSize;
        context.imageSmoothingEnabled = false;
        paint();
    }

    function renderSound() {
        soundButton.hidden = !questAudio.available;
        const enabled = questAudio.isEnabled();
        soundButton.setAttribute("aria-pressed", String(enabled));
        soundButton.title = enabled ? copy.disableSound : copy.enableSound;
        soundButton.querySelector("[data-sound-label]").textContent = enabled ? copy.soundOn : copy.soundOff;
    }

    function cardIcon(id) {
        if (id === "file") {
            const icon = element("span", "file-icon", "▤");
            icon.setAttribute("aria-hidden", "true");
            return icon;
        }
        const icon = skillIcons.get(id).cloneNode();
        icon.alt = "";
        icon.removeAttribute("title");
        return icon;
    }

    function renderInventory() {
        inventoryCount.textContent = `${run.collected.size} / ${run.level.pickups.length}`;
        inventory.replaceChildren(...run.level.pickups.map(([id]) => {
            const found = run.collected.has(id);
            const item = element("li");
            item.dataset.collected = String(found);
            const mark = element("span", "inventory-mark", found ? "✓" : "○");
            mark.setAttribute("aria-label", found ? copy.unlocked : copy.locked);
            item.append(cardIcon(id), element("span", "", id === "file" ? copy.file : questSkillNames[id]), mark);
            return item;
        }));
        resetButton.hidden = progress.completed === 0 && progress.inventory.every(items => items.length === 0);
    }

    function renderChapters() {
        chapterCount.textContent = `${progress.completed} / ${questLevels.length}`;
        progressBar.value = progress.completed;
        chapters.forEach((chapter, i) => {
            const state = i < progress.completed ? "done" : i === progress.completed ? "active" : "locked";
            chapter.dataset.state = state;
            chapter.disabled = state === "locked";
            if (state === "active") chapter.setAttribute("aria-current", "step");
            else chapter.removeAttribute("aria-current");
            chapter.querySelector("[data-chapter-state]").textContent = {
                done: copy.unlocked, active: copy.active, locked: copy.locked,
            }[state];
        });
    }

    function raceTime(score) {
        return questDaily.format(score, lang);
    }

    function updateRaceTimer() {
        const elapsed = attempt.startedAt === null ? 0 : performance.now() - attempt.startedAt;
        raceTimer.textContent = raceTime(attempt.score ?? (elapsed ? questDaily.scoreFrom(elapsed) : 0));
    }

    function updateRaceCoins() {
        raceCoins.textContent = `${run.collected.size} / ${run.level.pickups.length}`;
        raceCoins.dataset.ready = String(run.collected.size >= run.requiredPickups);
    }

    function renderRaceRecords() {
        const best = questDaily.bestFor(race.date);
        racePanel.querySelector("[data-race-best]").textContent = best === null ? "—" : raceTime(best);
        racePanel.querySelector("[data-race-streak]").textContent = raceCopy.days(questDaily.streak(race.today));

        for (const item of racePanel.querySelectorAll("[data-record-date]")) {
            const score = questDaily.bestFor(item.dataset.recordDate);
            item.textContent = score === null ? "" : raceTime(score);
        }
    }

    function setupRace() {
        game.querySelector("[data-story-panel]").hidden = true;
        game.querySelector("[data-race-hud]").hidden = false;
        game.querySelector("[data-game-intro]").textContent = race.target ? raceCopy.friendIntro(raceTime(race.target)) : raceCopy.intro;
        racePanel.hidden = false;
        const date = racePanel.querySelector("[data-race-date]");
        date.dateTime = race.date;
        date.textContent = questDaily.dateLabel(race.date, lang);
        racePanel.querySelector("[data-race-gold]").textContent = `≤ ${raceTime(race.course.gold)}`;
        racePanel.querySelector("[data-race-silver]").textContent = `≤ ${raceTime(race.course.silver)}`;
        if (race.target) {
            racePanel.querySelector("[data-race-friend-row]").hidden = false;
            racePanel.querySelector("[data-race-friend]").textContent = raceTime(race.target);
        }
        racePanel.querySelector("[data-race-today]").hidden = race.date === race.today && !race.target;
        const dates = questDaily.previousDates(race.today).filter(day => day !== race.date);
        for (const day of dates) {
            const row = element("li");
            const trail = link(questDaily.courseFor(day).names[lang], "", `?daily=${day}`);
            const when = element("time", "race-history-date", questDaily.dateLabel(day, lang));
            when.dateTime = day;
            const score = element("span", "race-history-score");
            score.dataset.recordDate = day;
            trail.append(when, score);
            row.append(trail);
            racePanel.querySelector("[data-race-history]").append(row);
        }
        renderRaceRecords();
    }

    function clearControls() {
        keys.clear();
        pointers.clear();
        nextJump = false;
    }

    function setPhase(nextPhase) {
        phase = nextPhase;
        overlay.hidden = phase === "playing";
        pauseButton.hidden = phase !== "playing";
        if (race) raceRetry.disabled = phase === "ready";
        if (phase === "playing") return;
        cancelAnimationFrame(frame);
        frame = 0;
        lastTick = 0;
        clearControls();
        if (race) {
            overlayTitle.textContent = phase === "done" ? raceCopy.finished :
                phase === "paused" ? copy.paused : race.course.names[lang];
            overlayText.textContent = phase === "done" ? raceCopy.finishText(raceTime(attempt.score)) :
                phase === "paused" ? raceCopy.paused : raceCopy.goal;
            playButton.textContent = phase === "done" ? raceCopy.retry : phase === "paused" ? copy.resume : raceCopy.start;
            return;
        }
        overlayTitle.textContent = phase === "done" ? copy.done :
            phase === "paused" ? copy.paused : copy.chapters[index].title;
        overlayText.textContent = phase === "done" ? copy.completion : copy.goal;
        playButton.textContent = phase === "done" ? copy.portfolio :
            phase === "paused" ? copy.resume : copy.play;
    }

    function loadChapter() {
        index = Math.min(progress.completed, questLevels.length - 1);
        const level = questLevels[index];
        run = questEngine.create(level, progress.inventory[index]);
        chapterID.textContent = `${copy.chapter} 0${index + 1} / 0${questLevels.length}`;
        levelName.textContent = copy.chapters[index].title;
        setPhase(progress.completed === questLevels.length ? "done" : "ready");
        speak(progress.completed === questLevels.length ? copy.completion : copy.stageHints[index]);
        renderChapters();
        renderInventory();
        paint();
    }

    function loadRace() {
        clearInterval(raceClock);
        attempt = { startedAt: null, score: null, setbacks: 0 };
        run = questEngine.create(race.level);
        chapterID.textContent = race.target ? raceCopy.challenge : raceCopy.race;
        levelName.textContent = race.course.names[lang];
        setPhase("ready");
        speak(raceCopy.hints[race.course.obstacle]);
        updateRaceTimer();
        updateRaceCoins();
        paint();
    }

    function retryRace() {
        if (dialog.open) dialog.close();
        loadRace();
        play();
    }

    function pause(focus = false) {
        if (phase !== "playing") return;
        setPhase("paused");
        if (focus) playButton.focus({ preventScroll: true });
    }

    function isHeld(codes, touch) {
        return codes.some(code => keys.has(code)) || [...pointers.values()].includes(touch);
    }

    function advance(now) {
        frame = 0;
        if (phase !== "playing") return;
        const elapsed = Math.min(Math.max((now - lastTick) / 1000, 0), .13);
        lastTick = now;
        const input = {
            axis: Number(isHeld(rightCodes, "right")) - Number(isHeld(leftCodes, "left")),
            jump: nextJump,
            hold: isHeld(jumpCodes, "jump"),
        };
        nextJump = false;
        for (const event of questEngine.step(run, input, elapsed)) handleEvent(event);
        paint();
        if (phase === "playing") frame = requestAnimationFrame(advance);
    }

    function play() {
        if (phase === "done") {
            if (race) retryRace();
            else location.hash = "portfolio";
            return;
        }
        if (phase === "playing" || dialog.open || game.hidden) return;
        questAudio.unlock();
        if (phase === "ready") questAudio.play("start");
        if (race && phase === "ready") {
            attempt.startedAt = performance.now();
            raceClock = window.setInterval(updateRaceTimer, 55);
        }
        setPhase("playing");
        stage.focus({ preventScroll: true });
        lastTick = performance.now();
        frame = requestAnimationFrame(advance);
    }

    function showDialog(kicker, title, content, focusTarget) {
        pause();
        focusAfterDialog = focusTarget;
        dialogContext.textContent = kicker;
        const heading = element("h2", "", title);
        heading.id = "quest-dialog-title";
        heading.tabIndex = -1;
        dialogBody.replaceChildren(heading, ...content);
        if (!dialog.open) dialog.showModal();
        dialog.scrollTop = 0;
        heading.focus({ preventScroll: true });
    }

    function showDossier(chapterIndex, justUnlocked) {
        const level = questLevels[chapterIndex];
        const chapter = copy.chapters[chapterIndex];
        const portrait = game.querySelector(".quest-profile img").cloneNode();
        const biography = portfolio.querySelector(`[data-bio-chapter="${chapterIndex}"]`).textContent;
        const bio = element("div", "bio-card");
        const bioText = element("div");
        bioText.append(element("h3", "", chapter.bio), element("p", "", biography));
        bio.append(portrait, bioText);
        const skills = element("ul", "dossier-skills");
        for (const [id] of level.pickups) {
            if (id === "file") continue;
            const li = element("li");
            li.append(cardIcon(id), element("span", "", questSkillNames[id]));
            skills.append(li);
        }

        const reward = element("div", "dossier-content");
        if (chapterIndex > 0) {
            const project = document.getElementById(level.section).cloneNode(true);
            project.removeAttribute("id");
            reward.append(project);
        }
        const actions = element("div", "dialog-actions");
        if (justUnlocked && progress.completed < questLevels.length) {
            actions.append(button(copy.next, "quest-button primary", () => {
                dialog.close();
                play();
            }));
        } else if (justUnlocked) {
            actions.append(link(copy.portfolio, "quest-button primary", "#portfolio"));
        } else {
            actions.append(button(copy.back, "quest-button primary", () => dialog.close()));
        }
        actions.append(link(copy.viewSection, "quest-button", `#${level.section}`));
        showDialog(
            justUnlocked ? `${copy.won} · ${chapterIndex + 1} / ${questLevels.length}` : copy.unlocked,
            chapter.reward,
            [bio, skills, reward, actions],
            justUnlocked ? playButton : chapters[chapterIndex]
        );
    }

    async function shareRace(message, url, feedback, fallback) {
        if (typeof navigator.share === "function") {
            try {
                await navigator.share({ title: "QA Quest", text: message, url });
                return;
            } catch (error) {
                if (error.name === "AbortError") return;
            }
        }
        try {
            await navigator.clipboard.writeText(`${message}\n${url}`);
            feedback.textContent = raceCopy.copied;
        } catch {
            fallback.hidden = false;
            fallback.focus();
            fallback.select();
            feedback.textContent = raceCopy.copyFallback;
        }
    }

    function saveRaceImage(track, time, grade, medal) {
        const scene = document.createElement("canvas");
        scene.width = 320;
        scene.height = 180;
        const sceneContext = scene.getContext("2d");
        sceneContext.imageSmoothingEnabled = false;
        drawQuest(sceneContext, run, sceneCopy, false);

        const card = document.createElement("canvas");
        card.width = 1080;
        card.height = 1080;
        const ink = card.getContext("2d");
        ink.imageSmoothingEnabled = false;
        ink.fillStyle = "#244d38";
        ink.fillRect(0, 0, card.width, card.height);
        ink.fillStyle = "#f8f2d9";
        ink.fillRect(36, 36, 1008, 1008);
        ink.drawImage(scene, 0, 45, 320, 135, 56, 174, 968, 408);
        ink.fillStyle = "#1f3d2d";
        ink.font = "900 76px system-ui, sans-serif";
        ink.fillText("QA Quest", 64, 130);
        ink.font = "650 35px system-ui, sans-serif";
        ink.fillText(track, 64, 650, 952);
        ink.font = "800 176px system-ui, sans-serif";
        ink.fillText(time, 58, 854, 952);
        ink.fillStyle = { gold: "#ecd079", silver: "#cbdddc", bronze: "#e5b898" }[medal];
        ink.fillRect(64, 907, 952, 86);
        ink.fillStyle = "#1f3d2d";
        ink.font = "750 39px system-ui, sans-serif";
        ink.fillText(grade, 88, 964, 900);

        const download = link("", "", card.toDataURL("image/png"));
        download.download = `qa-quest-${race.date}.png`;
        document.body.append(download);
        download.click();
        download.remove();
    }

    function finishRace() {
        clearInterval(raceClock);
        const score = questDaily.scoreFrom(performance.now() - attempt.startedAt);
        attempt.score = score;
        const isBest = questDaily.record(race.date, score);
        const medal = questDaily.medal(score, race.course);
        const coins = run.collected.size;
        const time = raceTime(score);
        const track = `${race.course.names[lang]} · ${questDaily.dateLabel(race.date, lang)}`;
        const grade = `${raceCopy[medal]} · ${raceCopy.coins} ${coins} / ${run.level.pickups.length}`;
        updateRaceTimer();
        renderRaceRecords();
        setPhase("done");

        const ticket = element("div", "race-ticket");
        ticket.dataset.medal = medal;
        ticket.append(
            element("p", "ticket-trail", track),
            element("strong", "ticket-time", time),
            element("p", "ticket-grade", grade)
        );
        const achievements = [];
        if (!attempt.setbacks) achievements.push(raceCopy.clean);
        if (coins === run.level.pickups.length) achievements.push(raceCopy.allCoins);
        if (achievements.length) ticket.append(element("p", "ticket-bonuses", achievements.join(" · ")));
        if (race.target) {
            const difference = score - race.target;
            const gap = raceTime(Math.abs(difference));
            const comparison = difference < 0 ? raceCopy.friendWon(gap) :
                difference > 0 ? raceCopy.friendLost(gap) : raceCopy.friendTied;
            ticket.append(element("p", "ticket-compare", comparison));
        }

        const share = questDaily.invitation(location.href, race.date, score);
        const message = raceCopy.shareText(track, time, raceCopy[medal], coins);
        const actions = element("div", "dialog-actions");
        const feedback = element("p", "share-feedback");
        feedback.setAttribute("role", "status");
        const fallback = element("textarea", "share-fallback");
        fallback.readOnly = true;
        fallback.hidden = true;
        fallback.value = `${message}\n${share}`;
        fallback.setAttribute("aria-label", raceCopy.copy);
        actions.append(
            button(raceCopy.retry, "quest-button primary", retryRace),
            button(typeof navigator.share === "function" ? raceCopy.share : raceCopy.copy,
                "quest-button", () => shareRace(message, share, feedback, fallback)),
            button(raceCopy.download, "quest-button quiet", () => saveRaceImage(track, time, grade, medal))
        );
        showDialog(isBest ? raceCopy.personalBest : raceCopy.race, raceCopy.finished,
            [ticket, actions, feedback, fallback], playButton);
    }

    function handleEvent(event) {
        const sound = event.kind === "pickup" && event.id === "file" ? "file" : event.kind;
        questAudio.play(sound);
        switch (event.kind) {
            case "pickup":
                if (race) {
                    updateRaceCoins();
                    if (run.collected.size === run.requiredPickups) speak(raceCopy.gateOpen, "pickup");
                    break;
                }
                progress.inventory[index] = [...run.collected];
                saveProgress();
                renderInventory();
                speak(event.id === "file" ? copy.fileCollected : copy.found(questSkillNames[event.id]), event.kind);
                break;
            case "checkpoint":
                speak(copy.checkpoint, event.kind);
                break;
            case "bug":
            case "fall":
                if (race) attempt.setbacks++;
                speak(copy[event.kind], event.kind);
                break;
            case "stomp":
            case "spring":
                speak(copy[event.kind], event.kind);
                break;
            case "missing":
                speak(copy.incomplete(event.remaining), event.kind);
                break;
            case "bridge":
                speak(raceCopy.plank, event.kind);
                break;
            case "finish": {
                if (race) {
                    finishRace();
                    break;
                }
                const finished = index;
                progress.completed = finished + 1;
                saveProgress();
                loadChapter();
                showDossier(finished, true);
                break;
            }
        }
    }

    function confirmReset() {
        const actions = element("div", "dialog-actions");
        actions.append(
            button(copy.cancel, "quest-button", () => dialog.close()),
            button(copy.startOver, "quest-button primary", () => {
                progress = cleanProgress(null);
                saveProgress();
                loadChapter();
                focusAfterDialog = playButton;
                dialog.close();
            })
        );
        showDialog(copy.startOver, copy.startOver, [element("p", "", copy.resetDetail), actions], resetButton);
    }

    function syncView() {
        const anchor = document.getElementById(location.hash.slice(1));
        const showPortfolio = Boolean(anchor && portfolio.contains(anchor));
        game.hidden = showPortfolio;
        portfolio.hidden = !showPortfolio;
        const currentLink = showPortfolio ? portfolioLink : race ? dailyLink : gameLink;
        for (const tab of [gameLink, dailyLink, portfolioLink]) {
            tab.hidden = false;
            if (tab === currentLink) tab.setAttribute("aria-current", "page");
            else tab.removeAttribute("aria-current");
        }
        gameLink.href = race ? location.pathname : "#game";
        homeLink.href = "#game";

        const search = race ? new URLSearchParams({ daily: race.date }) : null;
        if (race?.target) search.set("t", race.target);
        for (const link of languageLinks) {
            const path = link.getAttribute("href").split(/[?#]/)[0];
            link.href = path + (search ? `?${search}` : "") + (showPortfolio ? location.hash : "");
        }
        if (showPortfolio) {
            pause();
            if (dialog.open) dialog.close();
            const details = anchor.closest("details");
            if (details) details.open = true;
            if (anchor === portfolio) window.scrollTo(0, 0);
            else anchor.scrollIntoView();
        } else {
            window.scrollTo(0, 0);
            paint();
        }
    }

    playButton.addEventListener("click", play);
    raceRetry.addEventListener("click", retryRace);
    pauseButton.addEventListener("click", () => pause(true));
    soundButton.addEventListener("click", () => {
        questAudio.toggle();
        renderSound();
        if (phase === "playing") stage.focus({ preventScroll: true });
    });
    resetButton.addEventListener("click", confirmReset);
    canvas.addEventListener("pointerdown", () => {
        if (phase === "playing") stage.focus({ preventScroll: true });
    });
    chapters.forEach((chapter, chapterIndex) => {
        chapter.addEventListener("click", () => {
            if (chapterIndex < progress.completed) showDossier(chapterIndex, false);
            else if (chapterIndex === index) {
                stage.scrollIntoView({ block: "nearest" });
                play();
            }
        });
    });
    dialog.querySelector("[data-close]").addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => {
        dialogBody.replaceChildren();
        if (!game.hidden && phase !== "playing") focusAfterDialog?.focus({ preventScroll: true });
        focusAfterDialog = null;
    });

    document.addEventListener("keydown", event => {
        if (game.hidden || event.altKey || event.ctrlKey || event.metaKey) return;
        if (race && event.code === "KeyR" && !event.repeat && phase !== "ready" &&
            !event.target.closest?.("input, textarea, [contenteditable]")) {
            event.preventDefault();
            retryRace();
            return;
        }
        if (dialog.open) return;
        if (event.code === "Escape" && phase === "playing") {
            pause(true);
            return;
        }
        if (phase === "done" || !movementCodes.has(event.code) ||
            event.target.closest?.("a, button, input, select, textarea, [contenteditable]")) return;
        event.preventDefault();
        if (phase !== "playing") play();
        if (jumpCodes.includes(event.code) && !isHeld(jumpCodes, "jump")) nextJump = true;
        keys.add(event.code);
    });
    document.addEventListener("keyup", event => keys.delete(event.code));
    game.querySelectorAll("[data-touch]").forEach(control => {
        control.addEventListener("pointerdown", event => {
            if (dialog.open || phase === "done" || event.button > 0) return;
            event.preventDefault();
            if (phase !== "playing") play();
            const direction = control.dataset.touch;
            if (direction === "jump" && !isHeld(jumpCodes, "jump")) nextJump = true;
            pointers.set(event.pointerId, direction);
            control.setPointerCapture(event.pointerId);
        });
        for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
            control.addEventListener(type, event => pointers.delete(event.pointerId));
        }
    });

    window.addEventListener("blur", () => pause());
    document.addEventListener("visibilitychange", () => {
        if (document.hidden) pause();
    });
    window.addEventListener("hashchange", syncView);
    window.addEventListener("storage", event => {
        if (race) {
            renderRaceRecords();
            return;
        }
        if (event.key !== storageKey && event.key !== null) return;
        progress = readProgress();
        if (dialog.open) dialog.close();
        loadChapter();
    });
    smallScreen.addEventListener("change", sizeStage);
    reducedMotion.addEventListener("change", paint);

    renderSound();
    sizeStage();
    if (race) {
        setupRace();
        loadRace();
    } else {
        loadChapter();
    }
    syncView();
})();
