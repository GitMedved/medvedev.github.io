const questPixelSize = 3;

const drawQuest = (() => {
    "use strict";

    const { height, groundY, playerWidth, playerHeight, bugWidth, particleDuration } = questEngine;
    const px = value => Math.round(value / questPixelSize);
    const base = px(groundY);
    const screenHeight = px(height);
    const sceneryWidth = 560;
    const landscapes = new Map();
    const themes = {
        meadow: {
            sky: "#94d7ff", lowSky: "#b9ebfc", far: "#abdcc6", farShade: "#93d0b7",
            hill: "#8bd283", hillShade: "#68bc72", grass: "#79c853", grassLight: "#beea75",
            canopy: "#59ad63", canopyLight: "#8bd56d", canopyShade: "#429359", trunk: "#98734c",
            ground: "#c48a54", earth: "#dba56b", clay: "#ad7241", edge: "#44823f",
            stone: "#94a385", stoneLight: "#b7c4a4", stoneShade: "#738467",
            water: "#62c3e4", deepWater: "#449cc3",
            trees: [[11, 27], [102, 19], [218, 26], [305, 20], [439, 28], [528, 22]],
        },
        clearing: {
            sky: "#a2ddfb", lowSky: "#c3edfa", far: "#a9d8be", farShade: "#8dc9a5",
            hill: "#82bd7e", hillShade: "#62ad71", grass: "#6aa94c", grassLight: "#b4dc66",
            canopy: "#4e9e66", canopyLight: "#84cc6d", canopyShade: "#367959", trunk: "#a67e56",
            ground: "#be8857", earth: "#d4a16b", clay: "#9f673e", edge: "#3d7847",
            stone: "#9ca589", stoneLight: "#c1c7a8", stoneShade: "#758465",
            water: "#6ac8e0", deepWater: "#4da1bc",
            trees: [[11, 47], [41, 38], [75, 50], [120, 29], [153, 40], [234, 41], [272, 49], [310, 34], [361, 53], [417, 37], [479, 48], [541, 42]],
        },
        river: {
            sky: "#8dd5f8", lowSky: "#b9eaf6", far: "#a6d9c2", farShade: "#88cbb8",
            hill: "#70bc90", hillShade: "#59ab80", grass: "#70bd65", grassLight: "#b3e777",
            canopy: "#4eaa75", canopyLight: "#81cb79", canopyShade: "#438967", trunk: "#94734d",
            ground: "#bd8759", earth: "#d6a475", clay: "#a36d48", edge: "#3e8553",
            stone: "#97ac9b", stoneLight: "#b9c9b9", stoneShade: "#688780",
            water: "#71cfe3", deepWater: "#4da6c6",
            trees: [[19, 27], [148, 23], [221, 17], [349, 22], [470, 27], [529, 18]],
        },
    };

    function layer(width, height, fill) {
        const image = document.createElement("canvas");
        image.width = width;
        image.height = height;
        fill(image.getContext("2d"));
        return image;
    }

    function sprite(rows, colors) {
        return layer(Math.max(...rows.map(row => row.length)), rows.length, ctx => {
            rows.forEach((row, y) => {
                [...row].forEach((cell, x) => {
                    if (!colors[cell]) return;
                    ctx.fillStyle = colors[cell];
                    ctx.fillRect(x, y, 1, 1);
                });
            });
        });
    }

    const hiker = sprite([
        ".....oooooo......",
        "....oGGggggo.....",
        "....ogggggggoo...",
        "....ogggggggggo..",
        ".....osssSsso....",
        ".....osSsesoo....",
        "......osssssoo...",
        "..oo..osSssso....",
        ".oBboo..osoo.....",
        "obbBotTtttto.....",
        "obbboTttttoso....",
        "oBbboTttttosso...",
        ".obooTttttto.....",
        "..oooTttttoo.....",
        ".....oooooo......",
    ], {
        o: "#29443a", g: "#4ba968", G: "#a1dc70", s: "#f4b877", S: "#ffdd9e",
        e: "#273c36", B: "#e8b558", b: "#b7803f", t: "#59a8b5", T: "#a3d7cf",
    });

    const beetle = sprite([
        "..oo......o...",
        ".o..o....o.o..",
        "....oooooo.o..",
        "...oaaaAaoooo.",
        "..oaAaaAasooeo",
        ".oaaAaaaaaoooo",
        ".ooooooooooo..",
    ], { o: "#543b45", a: "#a65b69", A: "#e5917c", s: "#fdc189", e: "#fff7d9" });

    const coin = sprite([
        "...ooooo...",
        "..oLLLllo..",
        ".oLggggllo.",
        "oLggSSggllo",
        "oLgsSSsgllo",
        "oLggSSggllo",
        "oLggSSggllo",
        "oLggSSggllo",
        "oLggggggllo",
        "oLlgggglllo",
        ".olllllllo.",
        "..ooooooo..",
    ], { o: "#925323", L: "#fff2a1", l: "#d58925", g: "#f7bf3a", S: "#fffbe2", s: "#ffe375" });

    const mushroom = sprite([
        "........oooooooo........",
        ".....oooHHHHrrrrooo.....",
        "...ooHHHHsspprrrrrroo...",
        "..oHHsHHHHsppHsHHrrrro..",
        ".oHHssHHHHHHHssppHrrrro.",
        "oHHHHHHHHsHHHHsppHrrrsro",
        "orrrrrrrrrrrrrrrrrrrrrro",
        ".oooooooooooooooooooooo.",
        ".......obbbbbbbbo.......",
        "......obBbbbBbbo........",
        "......ooooooooo.........",
    ], { o: "#824d37", H: "#ed8260", r: "#c65b43", s: "#ffdeb1", p: "#fff3ce", B: "#fce6b2", b: "#d9ad77" });

    const notebook = sprite([
        "..oooooo...",
        ".oWWWWWWo..",
        "oWllWlWwo..",
        "oWWWWWWwo..",
        "oWlWllwwo..",
        "oWWWWWwwo..",
        "oWllllwwo..",
        "oWWWWWwwo..",
        ".obbbbbo...",
        "..ooooo....",
    ], { o: "#835331", W: "#fff0bf", w: "#ecc687", l: "#d6a969", b: "#b48251" });

    const cairn = sprite([
        ".....oo......",
        "....oSso.....",
        "...osSSso....",
        "...oooooo....",
        "..oSSsssoo...",
        "..osSsssso...",
        "..ooooooooo..",
        ".oSSssSsssso.",
        ".ossssssssdo.",
        "ooooooooooooo",
    ], { o: "#60736a", S: "#dae4c7", s: "#b0c2ae", d: "#9aaf9f" });

    function oval(ctx, x, y, rx, ry, color) {
        ctx.fillStyle = color;
        for (let i = -rx; i <= rx; i++) {
            const span = Math.floor(ry * Math.sqrt(1 - (i / rx) ** 2));
            ctx.fillRect(x + i, y - span, 1, span * 2 + 1);
        }
    }

    const cloud = layer(42, 20, ctx => {
        oval(ctx, 12, 13, 11, 5, "#dbf4ff");
        oval(ctx, 27, 13, 13, 5, "#dbf4ff");
        oval(ctx, 11, 10, 10, 4, "#fffef7");
        oval(ctx, 19, 8, 10, 7, "#fffef7");
        oval(ctx, 28, 8, 8, 5, "#fffef7");
        oval(ctx, 33, 11, 8, 4, "#fffef7");
        ctx.fillStyle = "#fffef7";
        ctx.fillRect(5, 10, 31, 4);
    });

    function drawHill(ctx, center, foot, radius, rise, color) {
        ctx.fillStyle = color;
        for (let i = -radius; i <= radius; i += 2) {
            const slope = Math.floor(rise * Math.sqrt(1 - (i / radius) ** 2));
            ctx.fillRect(center + i, foot - slope, 2, screenHeight - foot + slope);
        }
    }

    function drawTree(ctx, x, y, height, theme) {
        const crown = Math.round(height * .27);
        ctx.fillStyle = theme.trunk;
        ctx.fillRect(x - 2, y - height + crown, height >= 37 ? 5 : 3, height - crown + 2);
        if (height >= 37) {
            ctx.fillStyle = "#dfbf8b";
            ctx.fillRect(x - 1, y - height + crown + 5, 1, height - crown - 7);
        }
        const top = y - height + 5;
        oval(ctx, x, top + 8, crown + 2, crown, theme.canopyShade);
        oval(ctx, x - crown + 3, top + 7, crown, crown - 2, theme.canopy);
        oval(ctx, x + crown - 3, top + 6, crown, crown - 1, theme.canopy);
        oval(ctx, x - 3, top, crown, crown - 1, theme.canopy);
        oval(ctx, x - 4, top - 2, Math.max(3, crown - 4), Math.max(2, crown - 6), theme.canopyLight);
        ctx.fillStyle = theme.canopyLight;
        ctx.fillRect(x + crown - 1, top + 1, 3, 2);
    }

    function landscape(id, theme) {
        if (landscapes.has(id)) return landscapes.get(id);
        const scene = layer(sceneryWidth, screenHeight, ctx => {
            ctx.fillStyle = theme.lowSky;
            ctx.fillRect(0, 0, sceneryWidth, screenHeight);
            const shiftingHills = id === "river" ? 18 : 0;
            for (let i = 0; i < 7; i++) {
                drawHill(ctx, i * 105 - 17, 128, 71, 28 + (i * 13 + shiftingHills) % 20, theme.far);
                drawHill(ctx, i * 105 + 27, 132, 55, 18 + i * 9 % 20, theme.farShade);
            }
            for (let i = 0; i < 7; i++) {
                drawHill(ctx, i * 104 - 3, 142, 74, 21 + i * 11 % 15, theme.hill);
                drawHill(ctx, i * 100 + 30, 146, 62, 9 + i * 7 % 9, theme.hillShade);
            }
            if (id === "river") {
                ctx.fillStyle = theme.water;
                ctx.fillRect(0, 137, sceneryWidth, 16);
                ctx.fillStyle = "#baf2f6";
                for (let x = 3; x < sceneryWidth; x += 24) ctx.fillRect(x, 139 + x % 9, 10, 1);
            }
            ctx.fillStyle = theme.hillShade;
            ctx.fillRect(0, id === "river" ? 148 : 144, sceneryWidth, 36);
            for (const [x, height] of theme.trees) drawTree(ctx, x, base - 3, height, theme);
            ctx.fillStyle = theme.hill;
            for (let i = 0; i < 52; i++) {
                const x = i * 11 + i % 3;
                ctx.fillRect(x, base - 8 + i % 4, 3 + i % 6, 2);
            }
        });

        // Keep sky and hills separate so foreground movement is easy to read.
        const hillStart = 70;
        const hills = layer(sceneryWidth, screenHeight - hillStart, ctx => {
            ctx.drawImage(scene, 0, -hillStart);
        });
        landscapes.set(id, hills);
        return hills;
    }

    function drawBackdrop(ctx, width, run, theme, camera, motion) {
        ctx.fillStyle = theme.sky;
        ctx.fillRect(0, 0, width, screenHeight);
        ctx.fillStyle = theme.lowSky;
        ctx.fillRect(0, 70, width, 30);
        const shift = motion ? Math.floor(camera * .11) : 0;
        ctx.drawImage(landscape(run.level.id, theme), -shift, 70);
        const cloudDrift = motion ? Math.floor(camera * .07 + run.time * 2.3) : 0;
        [
            [12, 15, 39, 19], [85, 32, 27, 13], [145, 12, 53, 25],
            [232, 36, 38, 18], [286, 15, 49, 23], [367, 29, 33, 16], [431, 11, 45, 21],
        ].forEach(([x, y, w, h]) => {
            const offset = ((x - cloudDrift + 50) % 493 + 493) % 493 - 50;
            ctx.drawImage(cloud, offset, y, w, h);
        });
    }

    function water(ctx, x, width, theme, time) {
        const y = base + 13;
        ctx.fillStyle = theme.water;
        ctx.fillRect(x, y, width, screenHeight - y);
        ctx.fillStyle = theme.deepWater;
        ctx.fillRect(x, y + 8, width, screenHeight - y - 8);
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, width, screenHeight - y);
        ctx.clip();
        ctx.fillStyle = "#dcf7f8";
        const ripple = Math.floor(time * 13);
        for (let i = 0; i < 7; i++) {
            const offset = ((i * 11 + ripple) % (width + 10)) - 5;
            ctx.fillRect(x + offset, y + 1 + (i * 3) % 11, 4 + i % 3, 1);
        }
        ctx.restore();
    }

    function drawEarth(ctx, x, right, theme) {
        const width = right - x;
        ctx.fillStyle = theme.ground;
        ctx.fillRect(x, base, width, screenHeight - base);
        ctx.fillStyle = theme.earth;
        ctx.fillRect(x, base + 6, width, 5);
        ctx.fillStyle = theme.clay;
        ctx.fillRect(x, base + 4, width, 2);
        ctx.fillRect(x, screenHeight - 4, width, 4);
        ctx.fillStyle = theme.edge;
        ctx.fillRect(x, base + 3, width, 2);
        ctx.fillStyle = theme.grass;
        ctx.fillRect(x, base, width, 3);
        ctx.fillStyle = theme.grassLight;
        ctx.fillRect(x, base, width, 1);

        ctx.save();
        ctx.beginPath();
        ctx.rect(x, base - 6, width, screenHeight - base + 6);
        ctx.clip();
        for (let i = 0; x + i * 9 < right; i++) {
            const tile = x + i * 9;
            const speck = i * 13 % 8;
            ctx.fillStyle = theme.earth;
            ctx.fillRect(tile + 4, base + 15 + speck, 2, 1);
            ctx.fillRect(tile + 5, base + 16 + speck, 2, 1);
            ctx.fillStyle = theme.clay;
            ctx.fillRect(tile + 1, base + 22 - speck, 2, 2);
            ctx.fillStyle = theme.edge;
            ctx.fillRect(tile + 1, base - (1 + i % 3), 1, 1 + i % 3);
            if (i % 9 === 2) {
                ctx.fillRect(tile + 4, base - 5, 1, 5);
                ctx.fillStyle = "#fff4cc";
                ctx.fillRect(tile + 3, base - 6, 3, 1);
                ctx.fillRect(tile + 4, base - 7, 1, 3);
                ctx.fillStyle = "#e9b957";
                ctx.fillRect(tile + 4, base - 6, 1, 1);
            }
        }
        ctx.restore();
    }

    function drawRock(ctx, x, y, width, theme) {
        const depth = base - y;
        ctx.fillStyle = theme.stoneShade;
        ctx.fillRect(x + 5, y + 6, width - 7, depth - 6);
        ctx.fillRect(x + 2, y + 4, width - 3, depth - 15);
        ctx.fillStyle = theme.stone;
        ctx.fillRect(x, y + 3, width, 7);
        ctx.fillRect(x + 5, y + 10, width - 10, depth - 14);
        ctx.fillStyle = theme.stoneLight;
        for (let i = x + 7; i < x + width - 6; i += 9) {
            const height = 3 + i % 4;
            ctx.fillRect(i, y + 7 + i % 6, 5, height);
            ctx.fillRect(i + 2, y + 9 + i % 6 + height, 4, 2);
        }
        ctx.fillStyle = theme.edge;
        ctx.fillRect(x, y + 3, width, 1);
        ctx.fillStyle = theme.grass;
        ctx.fillRect(x, y, width, 3);
        ctx.fillStyle = theme.grassLight;
        ctx.fillRect(x + 2, y, width - 4, 1);
    }

    function drawBranch(ctx, x, y, width, theme) {
        const height = base - y;
        ctx.fillStyle = "#79533b";
        ctx.fillRect(x + 5, y + 5, 8, height - 5);
        ctx.fillRect(x + 32, y + 7, 4, Math.floor(height / 3));
        ctx.fillRect(x + 16, y + 16, 3, height - 16);
        ctx.fillStyle = theme.trunk;
        ctx.fillRect(x + 7, y + 8, 10, height - 8);
        ctx.fillRect(x + 13, y + 10, 15, 5);
        ctx.fillRect(x + 17, y + 13, 8, 7);
        ctx.fillStyle = "#79533b";
        ctx.fillRect(x, y + 2, width, 6);
        ctx.fillStyle = "#c79763";
        ctx.fillRect(x + 2, y + 4, width - 4, 2);
        ctx.fillStyle = theme.grass;
        ctx.fillRect(x, y, width, 3);
        ctx.fillStyle = theme.grassLight;
        ctx.fillRect(x + 2, y, width - 5, 1);
    }

    function drawTerrain(ctx, run, from, to, theme, motion) {
        run.level.ground.forEach(([start, end], index) => {
            if (px(end) >= from && px(start) <= to) drawEarth(ctx, px(start), px(end), theme);
            const next = run.level.ground[index + 1]?.[0];
            if (next && px(end) < to && px(next) > from) {
                water(ctx, px(end), px(next) - px(end), theme, motion ? run.time : 0);
            }
        });
        for (const [x, y, size, material] of run.level.ledges) {
            if (px(x + size) >= from && px(x) <= to) {
                const drawLedge = material === "branch" ? drawBranch : drawRock;
                drawLedge(ctx, px(x), px(y), px(x + size) - px(x), theme);
            }
        }
    }

    function label(ctx, text, x, y, ink = "#305338") {
        ctx.font = "bold 6px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const width = Math.ceil(ctx.measureText(text).width) + 6;
        const left = Math.round(x - width / 2);
        ctx.fillStyle = "#537b5480";
        ctx.fillRect(left, y - 3, width, 10);
        ctx.fillStyle = "#fffce7";
        ctx.fillRect(left, y - 4, width, 9);
        ctx.fillStyle = ink;
        ctx.fillText(text, x, y + 1);
    }

    function drawMarker(ctx, x, text, large) {
        const width = large ? 21 : 15;
        const height = large ? 17 : 12;
        ctx.drawImage(cairn, x - Math.floor(width / 2), base - height + 1, width, height);
        label(ctx, text, x, base - height - 5);
    }

    function drawFinishFlag(ctx, x, title, open) {
        const y = base - 24;
        ctx.fillStyle = "#604a30";
        ctx.fillRect(x - 2, y, 2, 24);
        ctx.fillStyle = open ? "#356b4d" : "#7a6b4b";
        ctx.fillRect(x, y, 17, 13);
        ctx.fillStyle = open ? "#fffce7" : "#edd2a6";
        for (let row = 0; row < 3; row++) {
            for (let column = row % 2; column < 4; column += 2) {
                ctx.fillRect(x + column * 4, y + row * 4, 4, 4);
            }
        }
        label(ctx, title, x + 2, y - 6);
    }

    function drawBridge(ctx, bridge, time, motion) {
        const age = time - bridge.breaksAt;
        if (age >= .35 || (age >= 0 && !motion)) return;
        const left = px(bridge.x);
        const width = px(bridge.end) - left;
        const y = px(bridge.y);
        const cracked = bridge.breaksAt !== Infinity;
        if (age < 0) {
            ctx.fillStyle = "#92643e";
            ctx.fillRect(left + 2, y + 4, 2, base + 15 - y);
            ctx.fillRect(left + width - 4, y + 4, 2, base + 15 - y);
            ctx.fillRect(left, y + 3, width, 3);
        }
        for (let x = 0; x < width; x += 5) {
            const drop = age >= 0 ? Math.floor(age ** 2 * (100 + x % 9 * 16)) : 0;
            const wobble = cracked && age < 0 && motion ? Math.floor(time * 22 + x) % 2 : 0;
            const top = y + drop + wobble;
            const strip = Math.min(4, width - x);
            ctx.fillStyle = cracked ? "#e3ab60" : "#eac787";
            ctx.fillRect(left + x, top, strip, 2);
            ctx.fillStyle = "#9a6544";
            ctx.fillRect(left + x, top + 2, strip, 2);
        }
    }

    function drawSpring(ctx, spring, run, copy, motion) {
        const x = px(spring.x);
        const width = px(spring.end) - x;
        const top = px(spring.y) + (motion && spring.compressedUntil > run.time ? 2 : 0);
        ctx.drawImage(mushroom, x, top, width, base - top + 1);
        label(ctx, copy.springSign, x + Math.floor(width / 2), px(spring.y) - 17, "#764b37");
    }

    function drawRaft(ctx, raft, time, copy, motion) {
        const x = px(raft.x);
        const y = px(raft.y);
        const width = px(raft.end) - x;
        const nearBank = px(raft.start) - 2;
        const farBank = px(raft.destination + raft.width) + 2;
        ctx.fillStyle = "#86613d";
        ctx.fillRect(nearBank - 4, base - 9, 3, 9);
        ctx.fillRect(farBank + 1, base - 9, 3, 9);
        ctx.fillStyle = "#ba8d57";
        ctx.fillRect(nearBank - 4, base - 9, 4, 2);
        ctx.fillRect(farBank, base - 9, 4, 2);
        label(ctx, copy.raftSign, nearBank - 26, base - 30, "#5e4a32");

        ctx.fillStyle = "#71492f";
        ctx.fillRect(x, y + 2, width, 5);
        ctx.fillRect(x + 2, y + 7, width - 4, 2);
        ctx.fillStyle = "#ac7548";
        ctx.fillRect(x + 1, y + 4, width - 2, 2);
        ctx.fillStyle = "#e6bd74";
        ctx.fillRect(x + 1, y, width - 2, 3);
        ctx.fillStyle = "#a27249";
        for (let gap = 5; gap < width - 2; gap += 6) ctx.fillRect(x + gap, y + 1, 1, 4);
        ctx.fillStyle = "#fff1c6";
        ctx.fillRect(x + 4, y, 1, 6);
        ctx.fillRect(x + width - 5, y, 1, 6);
        const ripple = motion ? Math.floor(time * 8) % 4 : 0;
        ctx.fillStyle = "#d6f5f8";
        ctx.fillRect(x + 2 + ripple, y + 9, 5, 1);
        ctx.fillRect(x + width - 7 - ripple, y + 10, 5, 1);
    }

    function drawPickup(ctx, [id, x, y], time, copy, motion) {
        const file = id === "file";
        const art = file ? notebook : coin;
        const turn = Math.floor(time * 7 + x / 91) % 6;
        const width = file || !motion ? art.width : [11, 9, 6, 4, 6, 9][turn];
        const lift = motion ? Math.round(Math.sin(time * 5 + x / 142) * 1.4) : 0;
        const left = px(x) - Math.floor(width / 2);
        const top = px(y) - Math.floor(art.height / 2) + lift;
        ctx.drawImage(art, left, top, width, art.height);
        const title = file ? copy.file : questSkillNames[id];
        if (title) label(ctx, title, px(x), top - 7, "#734c38");
    }

    function drawBeetle(ctx, bug, time, motion) {
        const x = px(bug.x + bugWidth / 2);
        const step = motion ? Math.floor(time * 14 + bug.offset) % 2 : 0;
        ctx.save();
        ctx.translate(x, base);
        ctx.scale(bug.facing, 1);
        ctx.drawImage(beetle, -7, -8 + step);
        ctx.fillStyle = "#543b45";
        ctx.fillRect(-5 + step, -2, 2, 2);
        ctx.fillRect(-1 - step, -2, 2, 2);
        ctx.fillRect(4 + step, -2, 2, 2);
        ctx.restore();
    }

    function drawHiker(ctx, player, time, motion) {
        const x = px(player.x + playerWidth / 2);
        const feet = px(player.y + playerHeight);
        const airborne = !player.grounded;
        const moving = motion && Math.abs(player.vx) > 25;
        const step = moving ? [-2, 0, 2, 0][Math.floor(time * 14) % 4] : 0;
        const bob = airborne ? 0 : Math.abs(step) / 2;
        ctx.save();
        ctx.translate(x, feet);
        ctx.scale(player.facing, 1);
        if (motion && player.immunity > 0 && Math.floor(time * 12) % 2) ctx.globalAlpha = .60;
        const forward = airborne ? 2 : step;
        const back = airborne ? -2 : -step;
        const lift = airborne ? 2 : 0;
        ctx.fillStyle = "#29443a";
        ctx.fillRect(-4 + back, -7 - lift, 4, 6);
        ctx.fillRect(0 + forward, -7, 4, 6);
        ctx.fillStyle = "#4d7458";
        ctx.fillRect(-3 + back, -6 - lift, 2, 4);
        ctx.fillRect(1 + forward, -6, 2, 4);
        ctx.fillStyle = "#694831";
        ctx.fillRect(-4 + back, -2 - lift, 5, 2);
        ctx.fillRect(forward, -2, 5, 2);
        ctx.drawImage(hiker, -8, -20 + bob);
        ctx.restore();
    }

    function drawSparkles(ctx, run, motion) {
        if (!motion) return;
        const dotCount = 6;
        for (const { x, y, expires, kind } of run.particles) {
            const life = Math.max(0, (expires - run.time) / particleDuration);
            const spread = 2 + (1 - life) * 13;
            ctx.globalAlpha = life;
            if (kind === "stomp" && life > .5) ctx.drawImage(beetle, px(x) - 7, base - 3, 14, 3);
            ctx.fillStyle = kind === "coin" || kind === "stomp" ? "#ffc347" : "#fff9d8";
            for (let i = 0; i < dotCount; i++) {
                const angle = i / dotCount * Math.PI * 2;
                ctx.fillRect(px(x) + Math.round(Math.cos(angle) * spread),
                    px(y) + Math.round(Math.sin(angle) * spread), 2, 2);
            }
        }
        ctx.globalAlpha = 1;
    }

    return (ctx, run, copy, motion) => {
        const width = ctx.canvas.width;
        const camera = Math.max(0, Math.min(px(run.player.x) - Math.round(width * .34), px(run.level.length) - width));
        const right = camera + width;
        const theme = themes[run.level.id];
        drawBackdrop(ctx, width, run, theme, camera, motion);
        ctx.save();
        ctx.translate(-camera, 0);
        drawTerrain(ctx, run, camera, right, theme, motion);
        for (const bridge of run.bridges) {
            if (px(bridge.end) >= camera && px(bridge.x) <= right) drawBridge(ctx, bridge, run.time, motion);
        }
        for (const spring of run.springs) {
            if (px(spring.end) + 28 >= camera && px(spring.x) - 28 <= right) drawSpring(ctx, spring, run, copy, motion);
        }
        for (const raft of run.rafts) {
            if (px(raft.destination + raft.width) >= camera && px(raft.start) - 50 <= right) {
                drawRaft(ctx, raft, run.time, copy, motion);
            }
        }

        const checkpoint = px(run.level.checkpoint);
        const exit = px(run.level.length - 78);
        if (checkpoint + 28 >= camera && checkpoint - 28 <= right) {
            drawMarker(ctx, checkpoint, run.checkpoint ? copy.reached : copy.flag, false);
        }
        if (exit + 32 >= camera && exit - 32 <= right) {
            const open = run.collected.size >= run.requiredPickups;
            const title = open ? copy.exit : copy.gather;
            if (run.level.requiredPickups) drawFinishFlag(ctx, exit, title, open);
            else drawMarker(ctx, exit, title, true);
        }
        for (const pickup of run.level.pickups) {
            const [id, x] = pickup;
            if (!run.collected.has(id) && px(x) >= camera - 19 && px(x) <= right + 19) {
                drawPickup(ctx, pickup, run.time, copy, motion);
            }
        }
        for (const bug of run.bugs) {
            if (px(bug.x) >= camera - 16 && px(bug.x) <= right + 16) {
                drawBeetle(ctx, bug, run.time, motion);
            }
        }
        drawHiker(ctx, run.player, run.time, motion);
        drawSparkles(ctx, run, motion);
        ctx.restore();
    };
})();
