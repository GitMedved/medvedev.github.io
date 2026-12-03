const questDaily = (() => {
    "use strict";

    const dayLength = 86_400_000;
    const firstDay = Date.UTC(2026, 11, 3) / dayLength;
    const recordPrefix = "qa-quest.daily.v1.";
    const maxScore = 360_000;
    const required = 3;
    const russianPlural = new Intl.PluralRules("ru");
    const russianDays = { one: "день", few: "дня", many: "дней", other: "дней" };
    const courses = [
        {
            id: "clearing", names: { en: "Crumbling Walkway", ru: "Хрупкая тропа" },
            obstacle: "bridge", length: 1850, checkpoint: 815, gold: 900, silver: 1450,
            ground: [[0, 510], [779, 1162], [1315, 1850]],
            ledges: [[260, 376, 156], [1450, 374, 172]],
            bridges: [[574, 416, 120], [1210, 421, 74]],
            bugs: [[422, 466, 67], [1000, 1090, 84], [1641, 1686, 80]],
            coins: [[180, 414], [334, 336], [634, 377], [923, 414], [1537, 333]],
        },
        {
            id: "meadow", names: { en: "Stepping Stones", ru: "Каменные ступени" },
            obstacle: "bugs", length: 1900, checkpoint: 945, gold: 850, silver: 1350,
            ground: [[0, 515], [626, 1195], [1310, 1900]],
            ledges: [[258, 376, 133], [770, 374, 152], [1380, 373, 170]],
            bugs: [[398, 464, 64], [1012, 1083, 82], [1604, 1687, 78]],
            coins: [[193, 414], [330, 336], [724, 414], [854, 331], [1470, 332]],
        },
        {
            id: "river", names: { en: "Across the Ford", ru: "Речная переправа" },
            obstacle: "raft", length: 1830, checkpoint: 516, gold: 980, silver: 1550,
            ground: [[0, 595], [868, 1290], [1400, 1830]],
            ledges: [[329, 375, 155], [1051, 375, 164]],
            bugs: [[209, 286, 68], [966, 1009, 81], [1580, 1664, 79]],
            rafts: [{ start: 600, destination: 742, width: 122, y: 486, period: 3.6 }],
            coins: [[173, 414], [405, 335], [921, 414], [1128, 333], [1519, 414]],
        },
        {
            id: "clearing", names: { en: "Treetop Shortcut", ru: "Кроны и корни" },
            obstacle: "spring", length: 1810, checkpoint: 865, gold: 850, silver: 1350,
            ground: [[0, 665], [775, 1240], [1360, 1810]],
            ledges: [[350, 312, 170, "branch"], [930, 374, 156], [1420, 375, 148]],
            springs: [[278, 426, 72]],
            bugs: [[138, 216, 70], [568, 618, 72], [1092, 1152, 90], [1585, 1622, 82]],
            coins: [[232, 414], [430, 271], [823, 414], [1012, 334], [1500, 335]],
        },
        {
            id: "meadow", names: { en: "Berry Hollow", ru: "Ягодная низина" },
            obstacle: "bridge", length: 1760, checkpoint: 814, gold: 790, silver: 1300,
            ground: [[0, 410], [560, 1000], [1140, 1760]],
            ledges: [[234, 379, 112], [672, 375, 151], [1252, 377, 158]],
            bridges: [[445, 450, 65], [1038, 421, 60]],
            bugs: [[340, 368, 59], [876, 933, 68], [1494, 1558, 83]],
            coins: [[164, 414], [288, 339], [740, 335], [1193, 414], [1333, 337]],
        },
        {
            id: "river", names: { en: "River Bend", ru: "Речной вираж" },
            obstacle: "raft", length: 1920, checkpoint: 1006, gold: 1030, silver: 1600,
            ground: [[0, 576], [725, 1105], [1369, 1920]],
            ledges: [[340, 374, 158], [1428, 377, 156]],
            bridges: [[611, 424, 82]],
            bugs: [[237, 309, 73], [813, 875, 82], [1652, 1710, 86]],
            rafts: [{ start: 1110, destination: 1242, width: 122, y: 486, period: 3.8 }],
            coins: [[193, 414], [413, 333], [652, 383], [922, 414], [1504, 338]],
        },
    ];

    const words = {
        en: {
            challenge: "Friend challenge", race: "Time trial",
            intro: "Play a short trail, set a time and challenge a friend on the same course.",
            friendIntro: time => `Your friend’s time is ${time}. Can you beat it?`,
            goal: "Collect any three coins, then race to the finish flag.",
            hints: {
                bridge: "The planks crack underfoot. Jump off before they fall.",
                bugs: "Land on a beetle to bounce up to the higher route.",
                raft: "Catch the raft and jump to the far bank.",
                spring: "Bounce on a mushroom or sprint along the lower trail.",
            },
            paused: "The clock keeps running. Press R or Restart for a fresh attempt.",
            start: "Start run", retry: "Restart", finished: "Run complete",
            finishText: time => `You finished in ${time}.`,
            finish: "Finish", gate: "Three coins to finish", gateOpen: "Finish unlocked!", plank: "The boards are giving way!",
            coins: "Coins", gold: "Gold", silver: "Silver", bronze: "Bronze",
            days: count => `${count} ${count === 1 ? "day" : "days"}`,
            personalBest: "New personal best", clean: "Clean run", allCoins: "All five coins",
            friendWon: time => `${time} faster than your friend`,
            friendLost: time => `${time} behind your friend`,
            friendTied: "You matched your friend’s time",
            share: "Share challenge", copy: "Copy challenge", copied: "Challenge copied.",
            download: "Save result image",
            copyFallback: "Select the challenge text and copy it.",
            shareText: (title, time, medal, coins) => `QA Quest · ${title}\n🏁 ${time} · ${medal} · ${coins}/5 coins\nCan you beat my time?`,
        },
        ru: {
            challenge: "Вызов от друга", race: "На время",
            intro: "Пройдите короткую трассу на время и бросьте вызов другу.",
            friendIntro: time => `Время друга — ${time}. Сможете быстрее?`,
            goal: "Соберите любые три монетки и доберитесь до финишного флага.",
            hints: {
                bridge: "Доски трещат под ногами. Успейте спрыгнуть.",
                bugs: "Прыгните на жука сверху, чтобы отскочить на верхнюю тропу.",
                raft: "Запрыгните на плот и спрыгните у другого берега.",
                spring: "Прыгайте на гриб, чтобы подняться на ветки, или бегите понизу.",
            },
            paused: "Таймер продолжает идти. Нажмите R или «Заново» для новой попытки.",
            start: "Начать забег", retry: "Заново", finished: "Забег завершён",
            finishText: time => `Ваше время — ${time}.`,
            finish: "Финиш", gate: "Соберите три монеты", gateOpen: "Финиш открыт!", plank: "Доски вот-вот провалятся!",
            coins: "Монеты", gold: "Золото", silver: "Серебро", bronze: "Бронза",
            days: count => `${count} ${russianDays[russianPlural.select(count)]}`,
            personalBest: "Личный рекорд", clean: "Без падений и столкновений", allCoins: "Все пять монет",
            friendWon: time => `Быстрее друга на ${time}`,
            friendLost: time => `До результата друга не хватило ${time}`,
            friendTied: "Вы повторили результат друга",
            share: "Поделиться вызовом", copy: "Скопировать вызов", copied: "Вызов скопирован.",
            download: "Скачать карточку",
            copyFallback: "Выделите и скопируйте текст вызова.",
            shareText: (title, time, medal, coins) => `QA Quest · ${title}\n🏁 ${time} · ${medal} · ${coins}/5 монет\nСможешь быстрее?`,
        },
    };

    const records = new Map();
    const isoDay = date => date.toISOString().slice(0, 10);
    const moveDate = (date, days) => isoDay(new Date(Date.parse(date) + days * dayLength));
    const modulo = (value, divisor) => ((value % divisor) + divisor) % divisor;
    const validScore = score => Number.isInteger(score) && score > 0 && score <= maxScore;

    function courseFor(date) {
        const index = Date.parse(date) / dayLength - firstDay;
        return courses[modulo(index, courses.length)];
    }

    function read(search, now = new Date()) {
        const parameters = new URLSearchParams(search);
        if (!parameters.has("daily")) return null;
        const today = isoDay(now);
        const requested = parameters.get("daily");
        const parsed = Date.parse(requested);
        const validDate = /^20\d\d-\d\d-\d\d$/.test(requested) && Number.isFinite(parsed) &&
            isoDay(new Date(parsed)) === requested;
        const date = validDate ? requested : today;
        const rawTarget = parameters.get("t");
        const target = validDate && /^\d{1,6}$/.test(rawTarget) && validScore(Number(rawTarget)) ? Number(rawTarget) : null;
        const course = courseFor(date);
        const variant = modulo(Math.floor((Date.parse(date) / dayLength - firstDay) / courses.length), 3);
        const pickups = course.coins.map(([x, y], i) => [`coin-${i}`, x + (variant - 1) * (i % 2 ? 8 : -8), y]);
        return { date, today, target, course, level: { ...course, pickups, requiredPickups: required } };
    }

    function previousDates(today) {
        return [1, 2, 3].map(offset => moveDate(today, -offset));
    }

    function dateLabel(date, lang) {
        return new Intl.DateTimeFormat(lang, { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(date));
    }

    function format(score, lang) {
        const minute = Math.floor(score / 6000);
        const seconds = String(Math.floor(score / 100) % 60).padStart(2, "0");
        const centiseconds = String(score % 100).padStart(2, "0");
        return `${minute}:${seconds}${lang === "ru" ? "," : "."}${centiseconds}`;
    }

    function scoreFrom(milliseconds) {
        return Math.max(1, Math.min(maxScore, Math.round(milliseconds / 10)));
    }

    function medal(score, course) {
        return score <= course.gold ? "gold" : score <= course.silver ? "silver" : "bronze";
    }

    function bestFor(date) {
        const memory = records.get(date) ?? Infinity;
        let saved;
        try {
            saved = Number(localStorage.getItem(recordPrefix + date));
        } catch {
            // The game keeps the record for this visit if storage is blocked.
        }
        const best = validScore(saved) ? Math.min(memory, saved) : memory;
        return best === Infinity ? null : best;
    }

    function record(date, score) {
        const previous = bestFor(date);
        if (previous !== null && previous <= score) return false;
        records.set(date, score);
        try {
            localStorage.setItem(recordPrefix + date, String(score));
        } catch {
            // Retain the session record above.
        }
        return true;
    }

    function streak(today) {
        let date = bestFor(today) ? today : moveDate(today, -1);
        let count = 0;
        while (bestFor(date)) {
            count++;
            date = moveDate(date, -1);
        }
        return count;
    }

    function invitation(page, date, score) {
        const url = new URL(page);
        url.search = new URLSearchParams({ daily: date, t: score });
        url.hash = "";
        return url.href;
    }

    return { words, courseFor, read, previousDates, dateLabel, format, scoreFrom, medal, bestFor, record, streak, invitation };
})();
