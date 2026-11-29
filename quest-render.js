const drawQuest = (() => {
    "use strict";

    const { height, groundY, playerWidth, playerHeight, bugWidth } = questEngine;
    const tileWidth = 340;

    function ready(image) {
        return image?.complete && image.naturalWidth;
    }

    function drawBackdrop(ctx, width, run, image, camera, motion) {
        if (!ready(image)) {
            const sky = ctx.createLinearGradient(0, 0, 0, height);
            sky.addColorStop(0, "#a9d5f2");
            sky.addColorStop(.62, "#edf3e7");
            sky.addColorStop(1, "#b7cb94");
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, width, height);
            return;
        }

        const ratio = image.naturalWidth / image.naturalHeight;
        const artWidth = Math.max(width * 1.12, height * ratio);
        const artHeight = artWidth / ratio;
        const drift = motion ? camera / (run.level.length - width) : .5;
        const parallax = width < 800 ? .15 + drift * .7 : drift;
        ctx.drawImage(image, -(artWidth - width) * parallax, (height - artHeight) * .54, artWidth, artHeight);
    }

    function contactShadow(ctx, x, y, width, opacity = .25) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, .23);
        const radius = width / 2;
        const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
        shade.addColorStop(0, `rgba(35, 34, 20, ${opacity})`);
        shade.addColorStop(1, "rgba(35, 34, 20, 0)");
        ctx.fillStyle = shade;
        ctx.fillRect(-radius, -radius, width, width);
        ctx.restore();
    }

    function drawObject(ctx, image, x, feet, maxWidth, maxHeight, facing = 1, tilt = 0) {
        if (!ready(image)) return;
        const scale = Math.min(maxWidth / image.naturalWidth, maxHeight / image.naturalHeight);
        const width = image.naturalWidth * scale;
        const height = image.naturalHeight * scale;
        ctx.save();
        ctx.translate(x, feet);
        ctx.scale(facing, 1);
        if (tilt) ctx.rotate(tilt);
        ctx.drawImage(image, -width / 2, -height, width, height);
        ctx.restore();
    }

    function drawStream(ctx, x, end, image, time) {
        const y = groundY + 51;
        const span = end - x;
        if (!ready(image)) {
            const gradient = ctx.createLinearGradient(0, y, 0, height);
            gradient.addColorStop(0, "#adcac3");
            gradient.addColorStop(1, "#597c69");
            ctx.fillStyle = gradient;
            ctx.fillRect(x - 6, y, span + 12, height - y);
            return;
        }

        const drift = Math.sin(time * .9) * 6;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - 6, y, span + 12, height - y);
        ctx.clip();
        ctx.drawImage(image, x - 16 + drift, y, span + 32, height - y + 2);
        ctx.restore();
    }

    function drawEarth(ctx, start, end, from, to, image, flowers, length) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(start, groundY - 10);
        ctx.lineTo(end, groundY - 10);
        ctx.lineTo(end, groundY + 2);
        ctx.lineTo(end === length ? end : end - 4, groundY + 29);
        ctx.lineTo(end, height);
        ctx.lineTo(start, height);
        ctx.lineTo(start ? start + 5 : start, groundY + 40);
        ctx.lineTo(start, groundY + 3);
        ctx.closePath();
        ctx.clip();

        ctx.fillStyle = "#8b7152";
        ctx.fillRect(start, groundY + 1, end - start, height - groundY);
        if (ready(image)) {
            const first = Math.floor(Math.max(from, start) / tileWidth);
            const last = Math.floor(Math.min(to, end) / tileWidth);
            for (let tile = first; tile <= last; tile++) {
                ctx.save();
                ctx.translate(tile * tileWidth, groundY - 10);
                if (tile % 2) {
                    ctx.translate(tileWidth, 0);
                    ctx.scale(-1, 1);
                }
                ctx.drawImage(image, 0, 0, tileWidth, height - groundY + 10);
                ctx.restore();
            }
        } else {
            ctx.fillStyle = "#6a8b42";
            ctx.fillRect(start, groundY - 3, end - start, 10);
        }
        ctx.restore();

        const stride = 143;
        const firstPatch = Math.max(0, Math.floor((from - start) / stride));
        for (let index = firstPatch; ; index++) {
            const x = start + 112 + index * stride + Math.sin(index * 4.8) * 24;
            if (x > Math.min(end - 24, to + 45)) break;
            drawObject(ctx, flowers, x, groundY + 4, 55 + 9 * (index % 3), 18, index % 2 ? -1 : 1);
        }
    }

    function drawTerrain(ctx, run, from, to, art, motion) {
        const { level } = run;
        level.ground.forEach(([start, end], index) => {
            const next = level.ground[index + 1]?.[0];
            if (next && next > from && end < to) drawStream(ctx, end, next, art.get("water"), motion ? run.time : 0);
        });

        const rock = art.get("rock");
        for (const [x, y, size] of level.ledges) {
            if (x + size < from || x > to || !ready(rock)) continue;
            contactShadow(ctx, x + size * .52, groundY, size * .97, .35);
            ctx.save();
            ctx.translate(x, y - 4);
            if (x % 2) {
                ctx.translate(size, 0);
                ctx.scale(-1, 1);
            }
            ctx.drawImage(rock, 0, 0, size, groundY - y + 8);
            ctx.restore();
        }

        for (const [start, end] of level.ground) {
            if (end < from || start > to) continue;
            drawEarth(ctx, start, end, from, to, art.get("ground"), art.get("flowers"), level.length);
        }
    }

    function label(ctx, text, x, y, accent = "#263a2d", size = 14) {
        ctx.save();
        ctx.font = `650 ${size}px system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const width = ctx.measureText(text).width + 16;
        const height = size + 9;
        ctx.fillStyle = "rgba(255, 253, 243, .96)";
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
            ctx.roundRect(x - width / 2, y - height / 2, width, height, 7);
        } else {
            ctx.rect(x - width / 2, y - height / 2, width, height);
        }
        ctx.fill();
        ctx.fillStyle = accent;
        ctx.fillText(text, x, y);
        ctx.restore();
    }

    function drawMarker(ctx, cairn, x, text, large = false) {
        const width = large ? 68 : 48;
        const height = large ? 70 : 47;
        contactShadow(ctx, x, groundY, width * 1.1);
        drawObject(ctx, cairn, x, groundY + 1, width, height, large ? -1 : 1);
        label(ctx, text, x, groundY - height - 13);
    }

    function drawPickup(ctx, item, run, art, copy) {
        const [id, x, y] = item;
        const isFile = id === "file";
        const image = art.get(isFile ? "notebook" : "leaf");
        const surface = run.solids.reduce((nearest, solid) => {
            return solid.x <= x && solid.end >= x && solid.y >= y ? Math.min(nearest, solid.y) : nearest;
        }, groundY);

        contactShadow(ctx, x, surface, 33);
        drawObject(ctx, image, x, surface + 1, isFile ? 42 : 33, isFile ? 37 : 30);
        label(ctx, isFile ? copy.file : questSkillNames[id], x, y - 10, isFile ? "#64492f" : "#304e38");
    }

    function drawBeetle(ctx, image, bug, time, motion) {
        const x = bug.x + bugWidth / 2;
        const gait = motion ? Math.sin(time * 19 + bug.offset) * .04 : 0;
        contactShadow(ctx, x, groundY + 1, bugWidth * 1.22, .33);
        drawObject(ctx, image, x, groundY + 1, bugWidth + 4, 21, bug.facing, gait);
    }

    function drawHiker(ctx, image, player, time, motion) {
        const x = player.x + playerWidth / 2;
        const feet = player.y + playerHeight;
        if (player.grounded) contactShadow(ctx, x + 2, feet, 41, .34);
        if (!ready(image)) return;

        const frameWidth = image.naturalWidth / 3;
        const frameHeight = image.naturalHeight / 2;
        const walking = motion && Math.abs(player.vx) > 25;
        const frame = !player.grounded ? 5 : walking ? 1 + Math.floor(time * 8.5) % 4 : 0;
        const size = 62;
        const width = size * frameWidth / frameHeight;
        ctx.save();
        ctx.translate(x, feet + 1);
        ctx.scale(player.facing, 1);
        ctx.drawImage(image, frame % 3 * frameWidth, Math.floor(frame / 3) * frameHeight,
            frameWidth, frameHeight, -width / 2, -size, width, size);
        ctx.restore();
    }

    function drawPickupNotes(ctx, run, copy, motion) {
        if (!motion) return;
        for (const { x, y, expires, file } of run.particles) {
            const life = Math.max(0, (expires - run.time) / .46);
            ctx.globalAlpha = life;
            label(ctx, file ? copy.file : "+1", x, y - 28 - (1 - life) * 17, "#314f3c", 13);
        }
        ctx.globalAlpha = 1;
    }

    return (ctx, run, art, copy, motion) => {
        const width = ctx.canvas.width;
        const camera = Math.min(Math.max(run.player.x - width * .34, 0), run.level.length - width);
        const to = camera + width;

        drawBackdrop(ctx, width, run, art.get(run.level.id), camera, motion);
        ctx.save();
        ctx.translate(-camera, 0);
        drawTerrain(ctx, run, camera, to, art, motion);

        const cairn = art.get("cairn");
        const checkpoint = run.level.checkpoint;
        const exit = run.level.length - 102;
        if (checkpoint >= camera - 85 && checkpoint <= to + 85) {
            drawMarker(ctx, cairn, checkpoint, run.checkpoint ? copy.reached : copy.flag);
        }
        if (exit <= to + 90 && exit >= camera - 90) {
            const open = run.collected.size === run.level.pickups.length;
            drawMarker(ctx, cairn, exit + 24, open ? copy.exit : copy.gather, true);
        }

        for (const pickup of run.level.pickups) {
            const [id, x] = pickup;
            if (!run.collected.has(id) && x >= camera - 55 && x <= to + 55) drawPickup(ctx, pickup, run, art, copy);
        }
        for (const bug of run.bugs) {
            if (bug.x >= camera - 48 && bug.x <= to + 48) drawBeetle(ctx, art.get("beetle"), bug, run.time, motion);
        }
        drawHiker(ctx, art.get("hiker"), run.player, run.time, motion);
        drawPickupNotes(ctx, run, copy, motion);
        ctx.restore();
    };
})();
