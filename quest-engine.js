const questEngine = (() => {
    "use strict";

    const width = 960;
    const height = 540;
    const groundY = 454;
    const playerWidth = 34;
    const playerHeight = 44;
    const bugWidth = 35;
    const bugHeight = 18;
    const spawnX = 65;
    const topSpeed = 292;
    const gravity = 1750;
    const jumpSpeed = 635;
    const stompSpeed = 540;
    const springSpeed = 835;
    const bridgeDelay = .52;
    const particleDuration = .46;
    const pickupRadius = 23;

    function playerAt(x, immunity = 0) {
        return {
            x, y: groundY - playerHeight, vx: 0, vy: 0, grounded: true, facing: 1,
            grace: 0, buffer: 0, immunity, surface: null, canShortenJump: false,
        };
    }

    function create(level, inventory = []) {
        const springs = (level.springs ?? []).map(([x, y, width]) => ({
            x, y, end: x + width, spring: true, compressedUntil: 0,
        }));
        const rafts = (level.rafts ?? []).map(raft => ({ ...raft, x: raft.start, end: raft.start + raft.width }));
        const bridges = (level.bridges ?? []).map(([x, y, width]) => ({
            x, y, end: x + width, fragile: true, breaksAt: Infinity,
        }));
        return {
            level,
            player: playerAt(spawnX),
            solids: [
                ...level.ground.map(([start, end]) => ({ x: start, end, y: groundY })),
                ...level.ledges.map(([x, y, size]) => ({ x, end: x + size, y })),
                ...springs,
                ...rafts,
                ...bridges,
            ],
            springs,
            rafts,
            bridges,
            bugs: level.bugs.map(([start, end, speed], index) => ({
                x: start, start, end, speed, offset: index * 19, facing: 1,
            })),
            collected: new Set(inventory),
            requiredPickups: level.requiredPickups ?? level.pickups.length,
            time: 0,
            checkpoint: false,
            atExit: false,
            finished: false,
            particles: [],
        };
    }

    function limit(value, min, max) {
        return Math.min(Math.max(value, min), max);
    }

    function moveBugs(run) {
        for (const bug of run.bugs) {
            const range = bug.end - bug.start;
            const distance = (run.time * bug.speed + bug.offset) % (range * 2);
            bug.x = bug.start + Math.min(distance, range * 2 - distance);
            bug.facing = distance < range ? 1 : -1;
        }
    }

    function moveRafts(run) {
        for (const raft of run.rafts) {
            const previousX = raft.x;
            const progress = (1 - Math.cos(run.time * 2 * Math.PI / raft.period)) / 2;
            raft.x = raft.start + (raft.destination - raft.start) * progress;
            raft.end = raft.x + raft.width;
            if (run.player.surface === raft) run.player.x += raft.x - previousX;
        }
    }

    function rebound(player, y, speed) {
        player.y = y - playerHeight;
        player.vy = -speed;
        player.grounded = false;
        player.surface = null;
        player.grace = 0;
        player.buffer = 0;
        player.canShortenJump = false;
    }

    function movePlayer(run, input, dt, events) {
        const player = run.player;
        player.immunity = Math.max(0, player.immunity - dt);
        player.grace = player.grounded ? .1 : Math.max(0, player.grace - dt);
        player.buffer = input.jump ? .13 : Math.max(0, player.buffer - dt);
        const desiredVelocity = input.axis * topSpeed;
        const acceleration = player.grounded ? 3100 : 2100;
        const velocityChange = limit(desiredVelocity - player.vx, -acceleration * dt, acceleration * dt);
        player.vx += velocityChange;
        if (input.axis) player.facing = input.axis;
        player.x = limit(player.x + player.vx * dt, 0, run.level.length - playerWidth);

        if (player.buffer && player.grace) {
            rebound(player, player.y + playerHeight, jumpSpeed);
            player.canShortenJump = true;
            events.push({ kind: "jump" });
        }
        if (player.canShortenJump && !input.hold && player.vy < -265) player.vy = -265;
        const oldBottom = player.y + playerHeight;
        player.vy += gravity * dt;
        player.y += player.vy * dt;
        player.grounded = false;
        player.surface = null;

        if (player.vy < 0) return;
        const newBottom = player.y + playerHeight;
        let surface = null;
        for (const plane of run.solids) {
            if (plane.fragile && run.time >= plane.breaksAt) continue;
            const crossesTop = oldBottom <= plane.y + .5 && newBottom >= plane.y;
            const overSurface = player.x + playerWidth > plane.x && player.x < plane.end;
            if (crossesTop && overSurface && (!surface || plane.y < surface.y)) surface = plane;
        }
        if (!surface) return;
        if (surface.spring) {
            rebound(player, surface.y, springSpeed);
            surface.compressedUntil = run.time + .16;
            run.particles.push({ x: player.x + playerWidth / 2, y: surface.y, expires: run.time + particleDuration, kind: "spring" });
            events.push({ kind: "spring" });
        } else {
            player.y = surface.y - playerHeight;
            player.vy = 0;
            player.grounded = true;
            player.surface = surface;
            if (surface.fragile && surface.breaksAt === Infinity) {
                surface.breaksAt = run.time + bridgeDelay;
                events.push({ kind: "bridge" });
            }
        }
    }

    function hitsBug(run, previousFeet, events) {
        const { player } = run;
        const feet = player.y + playerHeight;
        const top = groundY - bugHeight;
        if (feet < top || player.y + 5 >= groundY - 2) return false;

        const index = run.bugs.findIndex(bug =>
            player.x + playerWidth - 6 > bug.x + 5 && player.x + 6 < bug.x + bugWidth - 5
        );
        if (index < 0) return false;
        if (player.vy >= 0 && previousFeet <= top + .5) {
            const [bug] = run.bugs.splice(index, 1);
            rebound(player, top, stompSpeed);
            run.particles.push({ x: bug.x + bugWidth / 2, y: top, expires: run.time + particleDuration, kind: "stomp" });
            events.push({ kind: "stomp" });
            return false;
        }
        return player.immunity === 0 && feet > top + 10;
    }

    function respawn(run) {
        Object.assign(run.player, playerAt(run.checkpoint ? run.level.checkpoint + 12 : spawnX, .7));
        for (const bridge of run.bridges) bridge.breaksAt = Infinity;
        run.atExit = false;
    }

    function collectPickups(run, events) {
        const { player } = run;
        for (const [id, x, y] of run.level.pickups) {
            if (run.collected.has(id)) continue;
            const dx = x - limit(x, player.x, player.x + playerWidth);
            const dy = y - limit(y, player.y, player.y + playerHeight);
            if (dx * dx + dy * dy > pickupRadius * pickupRadius) continue;
            run.collected.add(id);
            run.particles.push({ x, y, expires: run.time + particleDuration, kind: id === "file" ? "file" : "coin" });
            events.push({ kind: "pickup", id });
        }
    }

    function checkExit(run, events) {
        const exitX = run.level.length - 102;
        const near = run.player.x + playerWidth >= exitX - 14 &&
            run.player.y + playerHeight >= groundY - 62;
        if (near) {
            const remaining = run.requiredPickups - run.collected.size;
            if (remaining <= 0) {
                run.finished = true;
                events.push({ kind: "finish" });
            } else if (!run.atExit) {
                events.push({ kind: "missing", remaining });
            }
        }
        run.atExit = near;
    }

    function step(run, input, elapsed) {
        const events = [];
        const steps = Math.max(1, Math.ceil(elapsed * 90));
        const dt = elapsed / steps;
        let control = input;
        for (let frame = 0; frame < steps && !run.finished; frame++) {
            run.time += dt;
            moveBugs(run);
            moveRafts(run);
            const previousFeet = run.player.y + playerHeight;
            movePlayer(run, control, dt, events);
            if (control.jump) control = { ...control, jump: false };
            const fell = run.player.y > height + 35;
            if (fell || hitsBug(run, previousFeet, events)) {
                respawn(run);
                events.push({ kind: fell ? "fall" : "bug" });
                break;
            }

            if (!run.checkpoint && run.player.x + playerWidth / 2 >= run.level.checkpoint) {
                run.checkpoint = true;
                events.push({ kind: "checkpoint" });
            }
            collectPickups(run, events);
            checkExit(run, events);
        }
        run.particles = run.particles.filter(particle => particle.expires > run.time);
        return events;
    }

    return { width, height, groundY, playerWidth, playerHeight, bugWidth, bugHeight, particleDuration, create, step };
})();
