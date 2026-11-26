(function (root) {
    'use strict';
    const N = 9;
    const OPEN = [
        '...#.#...',
        '#.......#',
        '.#.....#.',
        '.........',
        '.........',
        '.........',
        '.#.....#.',
        '#.......#',
        '...#.#...'
    ];
    const LAVA = [
        '#.......#',
        '.........',
        '~~.~~~.~~',
        '.........',
        '.........',
        '.........',
        '~~.~~~.~~',
        '.........',
        '#.......#'
    ];
    const L = {
        open: OPEN.map(r => [...r].map(c => (c === '#' ? 1 : 0))),
        pegs: Array.from({ length: N }, (_, y) => Array.from({ length: N }, (_, x) => ((x + y) % 2 === 1 && !(x % 4 === 1 && y % 4 === 0) && !(x % 4 === 3 && y % 4 === 2)) ? 1 : 0)),
        lava: LAVA.map(r => [...r].map(c => (c === '#' ? 1 : c === '~' ? 2 : 0))),
    };
    const WORLDS = [
        { key: 'open', name: 'Sandy Yard', theme: 'sand', stages: 10, hp: 1 },
        { key: 'pegs', name: 'Frost Cave', theme: 'ice', stages: 5, hp: 0.85, pegs: true, gift: { pattern: 'x', rarity: 2 } },
        { key: 'lava', name: 'Lava Forge', theme: 'lava', stages: 3, hp: 0.8, gift: { pattern: 'cross', rarity: 3 } },
    ];
    const LAST = WORLDS.reduce((a, w) => a + w.stages, 0);
    function worldOf(s) { let n = s; for (let i = 0; i < WORLDS.length; i++) {
        if (n <= WORLDS[i].stages)
            return i;
        n -= WORLDS[i].stages;
    } return WORLDS.length - 1; }
    function stageInWorld(s) { let n = s; for (let i = 0; i < WORLDS.length; i++) {
        if (n <= WORLDS[i].stages)
            return n;
        n -= WORLDS[i].stages;
    } return n; }
    function stageName(s) { return (worldOf(s) + 1) + '-' + stageInWorld(s); }
    function layoutKey(s) { return WORLDS[worldOf(s)].key; }
    function gridOf(key) { return L[key].map(r => r.slice()); }
    const DIAG = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
    const PATTERNS = {
        cross: { name: 'Cross', dirs: [[1, 0], [-1, 0], [0, 1], [0, -1]], base: 2, step: 1 },
        x: { name: 'X', dirs: DIAG, base: 2, step: 1 },
        row: { name: 'Row', dirs: [[1, 0], [-1, 0]], base: 4, step: 2 },
        col: { name: 'Column', dirs: [[0, 1], [0, -1]], base: 4, step: 2 },
    };
    const PATTERN_KEYS = Object.keys(PATTERNS);
    function flame(pat, rarity) { const p = PATTERNS[pat]; return Math.min(8, p.base + p.step * rarity); }
    const RARITY = [
        { name: 'Common', color: '#a7b0ba', tile: 'grey' },
        { name: 'Uncommon', color: '#61c45f', tile: 'green' },
        { name: 'Rare', color: '#4a98ec', tile: 'blue' },
        { name: 'Epic', color: '#b06ae6', tile: 'purple' },
        { name: 'Legendary', color: '#f4a33a', tile: 'orange' },
        { name: 'Mythic', color: '#ee5248', tile: 'red' },
    ];
    const ODDS = [
        [100, 0, 0, 0, 0, 0],
        [92, 8, 0, 0, 0, 0],
        [84, 15, 1, 0, 0, 0],
        [74, 22, 4, 0, 0, 0],
        [62, 28, 9, 1, 0, 0],
        [50, 32, 14, 3.5, 0.5, 0],
        [40, 34, 19, 6, 1, 0],
        [32, 34, 22, 9, 2.6, 0.4],
    ];
    const UPGRADE = [120, 250, 400, 550, 700, 850, 1000];
    const REELS = [1, 1, 2, 2, 3, 3, 4, 5];
    const SLOTS = [
        { id: 'shell', name: 'Shell', big: true },
        { id: 'fuse', name: 'Fuse', stat: 'blast' }, { id: 'core', name: 'Charge', stat: 'blast' },
        { id: 'spark', name: 'Spark Plug', stat: 'blast' }, { id: 'cap', name: 'Brass Cap', stat: 'hp' },
        { id: 'fins', name: 'Tail Fins', stat: 'hp' }, { id: 'ring', name: 'Ring', stat: 'blast' },
        { id: 'band', name: 'Casing Band', stat: 'hp' }, { id: 'charm', name: 'Charm', stat: 'hp' },
    ];
    const SLOT = {};
    for (const s of SLOTS)
        SLOT[s.id] = s;
    const PART_SLOTS = SLOTS.slice(1).map(s => s.id);
    const DEFAULTS = {
        startPowder: 100,
        powderMin: 60,
        powderCapH: 4,
        firstClear: 6,
        pouchChance: 0.15,
        pouch: 2,
        shellChance: 0.22,
        wsAfter: 0,
        autoAt: 11,
        autoResume: true,
        enemyHp: 1,
        enemyAtk: 1,
    };
    const C = {
        diff: 1.19, fuse: 1.0, plantT: 0.15, speed: 1.5, turn: 0.3, waves: 3, crates: 6,
        hp0: 80, hpGrow: 1.19, atk0: 30, atkGrow: 1.22, wave3: 1.4, boss: 3.2,
        wave0: 5, waveMax: 9, spawnPer: 2, aliveCap: 8, spawnMin: 3,
        coinKill: 3, coinGrow: 1.1, crateCoins: 2,
        blastBase: 50, hpBase: 200, partBase: 50, rarityMul: 2.2, lvMul: 1.12, sellRate: 0.06,
        shellSell: 6,
        crit: [0, 0.04, 0.08, 0.12, 0.16, 0.2], critMul: 2,
        stepT: 0.28,
        introT: 1.0,
    };
    const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
    const DIRS4 = DIRS8.slice(0, 4);
    const EDGE = [];
    for (let i = 0; i < N; i++) {
        EDGE.push([i, 0], [i, N - 1]);
        if (i > 0 && i < N - 1)
            EDGE.push([0, i], [N - 1, i]);
    }
    function cellsFor(grid, crates, pat, r, cx, cy) {
        const p = PATTERNS[pat];
        const out = [[cx, cy]];
        for (const [dx, dy] of p.dirs) {
            for (let k = 1; k <= r; k++) {
                const x = cx + dx * k, y = cy + dy * k;
                if (x < 0 || y < 0 || x >= N || y >= N || grid[y][x])
                    break;
                out.push([x, y]);
                if (crates && crates.has(x + ',' + y))
                    break;
            }
        }
        return out;
    }
    const hitsCache = {};
    function hitsAvg(key, pat, r) {
        const id = key + ':' + pat + ':' + r;
        if (hitsCache[id] != null)
            return hitsCache[id];
        const g = L[key];
        let s = 0, m = 0;
        for (let y = 0; y < N; y++)
            for (let x = 0; x < N; x++) {
                if (g[y][x])
                    continue;
                s += cellsFor(g, null, pat, r, x, y).length;
                m++;
            }
        return (hitsCache[id] = s / m);
    }
    function shellHits(key, sh) { return sh ? hitsAvg(key, sh.pattern, flame(sh.pattern, sh.rarity)) : 1; }
    function hitsHere(st, sh) { return shellHits(st.stage.key, sh === undefined ? st.eq.shell : sh); }
    function partPower(rarity, lv) { return Math.round(C.partBase * Math.pow(C.rarityMul, rarity) * Math.pow(C.lvMul, lv - 1)); }
    function makePart(st, slot, rarity, lv, pattern) {
        const p = { id: st.nextId++, slot, rarity };
        if (slot === 'shell')
            p.pattern = pattern || PATTERN_KEYS[Math.floor(st.rng() * PATTERN_KEYS.length)];
        else {
            p.lv = lv;
            p.pw = partPower(rarity, lv);
            p.stat = SLOT[slot].stat;
        }
        p.tier = rarity >= 4 ? 3 : rarity >= 2 ? 2 : 1;
        return p;
    }
    function sumStat(st, stat) { let s = 0; for (const k of PART_SLOTS) {
        const p = st.eq[k];
        if (p && p.stat === stat)
            s += p.pw;
    } return s; }
    function blast(st) { return C.blastBase + sumStat(st, 'blast'); }
    function maxHp(st) { return C.hpBase + sumStat(st, 'hp'); }
    function lv(st) { return blast(st) + maxHp(st); }
    function sellValue(p) { return p.slot === 'shell' ? C.shellSell * Math.pow(3, p.rarity) : Math.max(1, Math.ceil(p.pw * C.sellRate)); }
    function create(opts) {
        opts = opts || {};
        const st = {
            rng: opts.rng || Math.random,
            set: Object.assign({}, DEFAULTS, opts.settings || {}),
            diff: (opts.difficulty || 1) * C.diff,
            t: 0, powder: 0, coins: 0, best: 1, nextId: 1, powderT: 0,
            ws: { lv: 1, open: false },
            eq: {}, rack: {}, pending: null, from: null, queue: [], gift: null, gifts: {}, packs: 0, pulls: 0, cleared: {},
            autoPack: { on: false, timer: 0, stopped: null },
            ev: [], stats: { kills: 0, bites: 0, crates: 0, equips: 0, sells: 0, fails: 0, clears: 0, swaps: 0, failAt: {}, firstFail: 0, reach: {} },
        };
        st.powder = st.set.startPowder;
        st.ws.open = st.packs >= st.set.wsAfter;
        for (const s of SLOTS)
            st.eq[s.id] = null;
        st.eq.shell = makePart(st, 'shell', 0, 0, 'cross');
        startStage(st, 1);
        return st;
    }
    function passable(grid, crates, pegs, x, y, dx, dy) {
        const a = x + dx, b = y + dy;
        const free = (u, v) => u >= 0 && v >= 0 && u < N && v < N && !grid[v][u] && !crates.has(u + ',' + v);
        if (!free(a, b))
            return false;
        if (!dx || !dy)
            return true;
        const side = (u, v) => free(u, v) || (pegs && u >= 0 && v >= 0 && u < N && v < N && grid[v][u] === 1 && !crates.has(u + ',' + v));
        return side(a, y) && side(x, b);
    }
    function reachable(grid, crates, pegs) {
        let open = 0, sx = -1, sy = -1;
        for (let y = 0; y < N; y++)
            for (let x = 0; x < N; x++)
                if (!grid[y][x] && !crates.has(x + ',' + y)) {
                    open++;
                    if (sx < 0) {
                        sx = x;
                        sy = y;
                    }
                }
        const seen = new Set([sx + ',' + sy]);
        const stack = [[sx, sy]];
        while (stack.length) {
            const [x, y] = stack.pop();
            for (const [dx, dy] of DIRS8) {
                const a = x + dx, b = y + dy, k = a + ',' + b;
                if (seen.has(k) || !passable(grid, crates, pegs, x, y, dx, dy))
                    continue;
                seen.add(k);
                stack.push([a, b]);
            }
        }
        return seen.size === open;
    }
    function startStage(st, s) {
        const prevWorld = st.stage ? st.stage.world : 0;
        const key = layoutKey(s);
        const grid = gridOf(key);
        const crates = new Set();
        let guard = 0;
        while (crates.size < C.crates && guard++ < 400) {
            const x = 1 + Math.floor(st.rng() * (N - 2)), y = 1 + Math.floor(st.rng() * (N - 2)), k = x + ',' + y;
            if (grid[y][x] || (Math.abs(x - 4) <= 1 && Math.abs(y - 4) <= 1) || crates.has(k))
                continue;
            crates.add(k);
            if (!reachable(grid, crates, !!WORLDS[worldOf(s)].pegs))
                crates.delete(k);
        }
        st.stage = { s, key, world: worldOf(s), grid, crates, wave: 0, enemies: [], marks: [], need: 0, spawned: 0, phase: 'intro', phaseT: C.introT, booms: 0 };
        const a0 = (0.15 + st.rng() * 0.2 + Math.floor(st.rng() * 4) * 0.5) * Math.PI;
        st.bomb = { cx: 4, cy: 4, x: 4.5, y: 4.5, vx: Math.cos(a0) * C.speed, vy: Math.sin(a0) * C.speed, fuse: C.fuse, hp: maxHp(st), hit: 0 };
        if (s > st.best)
            st.best = s;
        if (st.stats.reach[s] == null)
            st.stats.reach[s] = st.t;
        const w = st.stage.world, gw = WORLDS[w].gift;
        if (gw && !st.gifts[w] && !st.gift) {
            const same = [st.eq.shell, st.rack[gw.pattern]].filter(p => p && p.pattern === gw.pattern).map(p => p.rarity);
            st.gift = makePart(st, 'shell', Math.min(RARITY.length - 1, Math.max(gw.rarity, ...same.map(r => r + 1))), 0, gw.pattern);
            st.gift.gift = w;
        }
        st.ev.push({ type: 'stage', s, world: w !== prevWorld });
        if (w !== prevWorld)
            st.ev.push({ type: 'world', w, gift: st.gift });
    }
    function enemyHp(st, s, wave, boss) {
        return Math.round(C.hp0 * Math.pow(C.hpGrow, s - 1) * WORLDS[worldOf(s)].hp * (wave === C.waves ? C.wave3 : 1) * (boss ? C.boss : 1) * st.diff * st.set.enemyHp);
    }
    function enemyAtk(st, s, boss) { return Math.max(1, Math.round(C.atk0 * Math.pow(C.atkGrow, s - 1) * (boss ? 2 : 1) * st.diff * st.set.enemyAtk)); }
    function waveSize(s) { return Math.min(C.waveMax, C.wave0 + Math.floor((s - 1) / 3)); }
    function isBossStage(s) { return stageInWorld(s) === WORLDS[worldOf(s)].stages; }
    function nextWave(st) {
        const g = st.stage;
        g.wave++;
        g.need = waveSize(g.s) + (g.wave === C.waves && isBossStage(g.s) ? 1 : 0);
        g.spawned = 0;
        g.marks = [];
        g.enemies = [];
        st.ev.push({ type: 'wave', wave: g.wave });
        placeMarks(st);
    }
    function retryWave(st) {
        const g = st.stage;
        g.wave--;
        nextWave(st);
        st.bomb.hp = maxHp(st);
        st.ev.push({ type: 'retry', wave: g.wave });
    }
    function blocked(st, x, y) {
        if (x < 0 || y < 0 || x >= N || y >= N)
            return true;
        return st.stage.grid[y][x] !== 0 || st.stage.crates.has(x + ',' + y);
    }
    function placeMarks(st) {
        const g = st.stage, bx = st.bomb.cx, by = st.bomb.cy;
        let n = Math.min(C.spawnPer, g.need - g.spawned - g.marks.length, C.aliveCap - g.enemies.length - g.marks.length);
        const used = new Set([...g.marks.map(m => m.x + ',' + m.y), ...g.enemies.map(e => e.cx + ',' + e.cy)]);
        while (n-- > 0) {
            let pool = EDGE.filter(([x, y]) => !blocked(st, x, y) && !used.has(x + ',' + y) && Math.max(Math.abs(x - bx), Math.abs(y - by)) >= C.spawnMin);
            if (!pool.length)
                pool = EDGE.filter(([x, y]) => !blocked(st, x, y) && !used.has(x + ',' + y) && (x !== bx || y !== by));
            if (!pool.length)
                break;
            const [x, y] = pool[Math.floor(st.rng() * pool.length)];
            used.add(x + ',' + y);
            const boss = g.wave === C.waves && isBossStage(g.s) && g.spawned + g.marks.length === g.need - 1;
            g.marks.push({ x, y, boss });
            st.ev.push({ type: 'mark', x, y, boss });
        }
    }
    function spawnMarks(st) {
        const g = st.stage;
        for (const m of g.marks) {
            const hp = enemyHp(st, g.s, g.wave, m.boss);
            g.enemies.push({ id: st.nextId++, cx: m.x, cy: m.y, x: m.x, y: m.y, hp, max: hp, atk: enemyAtk(st, g.s, m.boss), boss: m.boss, hit: 0, born: 0 });
            g.spawned++;
            st.ev.push({ type: 'spawn', x: m.x, y: m.y, boss: m.boss });
        }
        g.marks = [];
    }
    function canHop(st, x, y, dx, dy) { const g = st.stage; return passable(g.grid, g.crates, !!WORLDS[g.world].pegs, x, y, dx, dy); }
    function bfs(st, sx, sy) {
        const d = new Array(N * N).fill(1e9);
        d[sy * N + sx] = 0;
        const q = [[sx, sy]];
        while (q.length) {
            const [x, y] = q.shift();
            for (const [dx, dy] of DIRS8) {
                const a = x + dx, b = y + dy;
                if (!canHop(st, x, y, dx, dy) || d[b * N + a] < 1e9)
                    continue;
                d[b * N + a] = d[y * N + x] + 1;
                q.push([a, b]);
            }
        }
        return d;
    }
    function stepEnemies(st) {
        const g = st.stage, b = st.bomb;
        const dist = bfs(st, b.cx, b.cy);
        const taken = new Set(g.enemies.map(e => e.cx + ',' + e.cy));
        const biters = [];
        for (const e of g.enemies) {
            const here = dist[e.cy * N + e.cx];
            if (here === 1) {
                biters.push(e);
                continue;
            }
            let best = here, opts = [];
            for (const [dx, dy] of DIRS8) {
                const a = e.cx + dx, c = e.cy + dy;
                if (!canHop(st, e.cx, e.cy, dx, dy) || taken.has(a + ',' + c))
                    continue;
                const d = dist[c * N + a];
                if (d < best) {
                    best = d;
                    opts = [[a, c]];
                }
                else if (d === best && d < here)
                    opts.push([a, c]);
            }
            if (!opts.length)
                continue;
            const [a, c] = opts[Math.floor(st.rng() * opts.length)];
            taken.delete(e.cx + ',' + e.cy);
            taken.add(a + ',' + c);
            e.cx = a;
            e.cy = c;
        }
        for (const e of biters) {
            if (st.stage.phase !== 'play')
                break;
            g.enemies.splice(g.enemies.indexOf(e), 1);
            bite(st, e);
        }
    }
    function turnBomb(st, keepX, keepY) {
        const b = st.bomb, sx = Math.sign(b.vx), sy = Math.sign(b.vy);
        let a = Math.atan2(b.vy, b.vx) + (st.rng() - 0.5) * C.turn * 2;
        const m = ((a % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2);
        if (m < 0.3)
            a += 0.3 - m;
        else if (m > Math.PI / 2 - 0.3)
            a -= m - (Math.PI / 2 - 0.3);
        b.vx = Math.cos(a) * C.speed;
        b.vy = Math.sin(a) * C.speed;
        if (keepX && Math.sign(b.vx) !== sx)
            b.vx = -b.vx;
        if (keepY && Math.sign(b.vy) !== sy)
            b.vy = -b.vy;
    }
    const BR = 0.3, ER = 0.34, PR = 0.33;
    function touching(st, px, py, squaresOnly) {
        const pegs = WORLDS[st.stage.world].pegs;
        for (let cy = Math.floor(py - BR); cy <= Math.floor(py + BR); cy++)
            for (let cx = Math.floor(px - BR); cx <= Math.floor(px + BR); cx++) {
                if (!blocked(st, cx, cy))
                    continue;
                if (pegs && cx >= 0 && cy >= 0 && cx < N && cy < N && st.stage.grid[cy][cx] === 1) {
                    if (!squaresOnly && Math.hypot(px - cx - 0.5, py - cy - 0.5) < BR + PR - 1e-9)
                        return [cx, cy];
                    continue;
                }
                const nx = Math.max(cx, Math.min(px, cx + 1)), ny = Math.max(cy, Math.min(py, cy + 1));
                if ((px - nx) * (px - nx) + (py - ny) * (py - ny) < BR * BR - 1e-9)
                    return [cx, cy];
            }
        return null;
    }
    function solidKind(st, c) { const [x, y] = c; return x < 0 || y < 0 || x >= N || y >= N ? 'wall' : st.stage.grid[y][x] === 2 ? 'lava' : st.stage.grid[y][x] ? 'stone' : 'crate'; }
    function unstick(st) {
        const b = st.bomb;
        if (!touching(st, b.x, b.y))
            return;
        let best = null, bd = 1e9;
        for (let y = 0; y < N; y++)
            for (let x = 0; x < N; x++) {
                if (blocked(st, x, y))
                    continue;
                const d = (x + 0.5 - b.x) ** 2 + (y + 0.5 - b.y) ** 2;
                if (d < bd) {
                    bd = d;
                    best = [x, y];
                }
            }
        if (best) {
            b.x = best[0] + 0.5;
            b.y = best[1] + 0.5;
        }
    }
    function moveBomb(st, dt) {
        const b = st.bomb;
        unstick(st);
        let hitX = null, hitY = null;
        const nx = b.x + b.vx * dt, cX = touching(st, nx, b.y, true);
        if (cX) {
            hitX = { c: cX, x: b.x + Math.sign(b.vx) * BR, y: b.y };
            b.vx = -b.vx;
        }
        else
            b.x = nx;
        const ny = b.y + b.vy * dt, cY = touching(st, b.x, ny, true);
        if (cY) {
            hitY = { c: cY, x: b.x, y: b.y + Math.sign(b.vy) * BR };
            b.vy = -b.vy;
        }
        else
            b.y = ny;
        const hit = hitX || hitY;
        if (hit) {
            turnBomb(st, !!hitX, !!hitY);
            st.ev.push({ type: 'bounce', kind: solidKind(st, hit.c), cell: hit.c, x: hit.x, y: hit.y, ax: hitX ? (hitY ? 'xy' : 'x') : 'y' });
        }
        const g = st.stage, round = [];
        if (WORLDS[g.world].pegs)
            for (let cy = Math.floor(b.y - 1); cy <= Math.floor(b.y + 1); cy++)
                for (let cx = Math.floor(b.x - 1); cx <= Math.floor(b.x + 1); cx++)
                    if (cx >= 0 && cy >= 0 && cx < N && cy < N && g.grid[cy][cx] === 1)
                        round.push({ x: cx + 0.5, y: cy + 0.5, r: PR, cell: [cx, cy] });
        for (const e of g.enemies)
            round.push({ x: e.x + 0.5, y: e.y + 0.5, r: ER, e });
        for (const o of round) {
            const dx = b.x - o.x, dy = b.y - o.y, d = Math.hypot(dx, dy);
            if (d >= BR + o.r || d < 1e-6)
                continue;
            const ux = dx / d, uy = dy / d, vn = b.vx * ux + b.vy * uy;
            const push = o.e ? Math.min(BR + o.r - d, 0.06) : BR + o.r - d;
            const px = b.x + ux * push, py = b.y + uy * push;
            if (!touching(st, px, py)) {
                b.x = px;
                b.y = py;
            }
            else if (!o.e) {
                const a0 = Math.atan2(uy, ux), R = BR + o.r + 1e-6;
                for (const da of [0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.2, -1.2, 1.57, -1.57]) {
                    const qx = o.x + Math.cos(a0 + da) * R, qy = o.y + Math.sin(a0 + da) * R;
                    if (!touching(st, qx, qy)) {
                        b.x = qx;
                        b.y = qy;
                        break;
                    }
                }
            }
            if (vn < 0) {
                b.vx -= 2 * vn * ux;
                b.vy -= 2 * vn * uy;
                turnBomb(st);
                if (b.vx * ux + b.vy * uy < 0) {
                    b.vx = -b.vx;
                    b.vy = -b.vy;
                }
                const at = { x: b.x - ux * BR, y: b.y - uy * BR };
                if (o.e) {
                    o.e.bonk = 0.25;
                    st.ev.push({ type: 'bounce', kind: 'slime', id: o.e.id, x: at.x, y: at.y });
                }
                else
                    st.ev.push({ type: 'bounce', kind: 'peg', cell: o.cell, x: at.x, y: at.y });
            }
        }
        b.cx = Math.floor(b.x);
        b.cy = Math.floor(b.y);
        if (blocked(st, b.cx, b.cy)) {
            let best = null, bd = 1e9;
            for (let y = b.cy - 1; y <= b.cy + 1; y++)
                for (let x = b.cx - 1; x <= b.cx + 1; x++) {
                    if (blocked(st, x, y))
                        continue;
                    const d = (x + 0.5 - b.x) ** 2 + (y + 0.5 - b.y) ** 2;
                    if (d < bd) {
                        bd = d;
                        best = [x, y];
                    }
                }
            if (best) {
                b.cx = best[0];
                b.cy = best[1];
            }
        }
        if (b.hit > 0)
            b.hit -= dt;
    }
    function explode(st) {
        const g = st.stage, b = st.bomb;
        const cx = b.cx, cy = b.cy;
        const sh = st.eq.shell;
        const cells = cellsFor(g.grid, g.crates, sh.pattern, flame(sh.pattern, sh.rarity), cx, cy);
        const set = new Set(cells.map(c => c[0] + ',' + c[1]));
        const cc = C.crit[sh.rarity] || 0, crit = cc > 0 && st.rng() < cc;
        const dmg = blast(st) * (crit ? C.critMul : 1);
        g.booms++;
        if (crit)
            st.stats.crits = (st.stats.crits || 0) + 1;
        st.ev.push({ type: 'boom', cells, x: cx, y: cy, pat: sh.pattern, crit: crit && g.enemies.some(e => set.has(e.cx + ',' + e.cy)) });
        for (const k of [...g.crates]) {
            if (!set.has(k))
                continue;
            g.crates.delete(k);
            const [x, y] = k.split(',').map(Number);
            st.coins += C.crateCoins;
            st.stats.crates++;
            st.ev.push({ type: 'crate', x, y });
            st.ev.push({ type: 'drop', kind: 'coin', x, y, n: C.crateCoins });
            if (st.rng() < st.set.pouchChance) {
                st.powder += st.set.pouch;
                st.ev.push({ type: 'drop', kind: 'powder', x, y, n: st.set.pouch });
            }
        }
        for (const e of g.enemies) {
            if (!set.has(e.cx + ',' + e.cy))
                continue;
            e.hp -= dmg;
            e.hit = 0.2;
            st.ev.push({ type: 'dmg', x: e.x, y: e.y, n: dmg, crit });
            if (e.hp <= 0) {
                const coins = Math.ceil(C.coinKill * Math.pow(C.coinGrow, g.s - 1) * (e.boss ? 5 : 1));
                st.coins += coins;
                st.stats.kills++;
                st.ev.push({ type: 'kill', x: e.x, y: e.y, boss: e.boss });
                st.ev.push({ type: 'drop', kind: 'coin', x: e.x, y: e.y, n: coins });
            }
        }
        g.enemies = g.enemies.filter(e => e.hp > 0);
        stepEnemies(st);
        spawnMarks(st);
        placeMarks(st);
        st.ev.push({ type: 'step' });
        b.fuse = C.fuse;
    }
    function bite(st, e) {
        const b = st.bomb, g = st.stage;
        b.hp -= e.atk;
        b.hit = 0.3;
        st.stats.bites++;
        st.ev.push({ type: 'bite', x: e.x, y: e.y, n: e.atk, boss: e.boss });
        if (b.hp <= 0) {
            b.hp = 0;
            g.phase = 'fail';
            g.phaseT = 1.8;
            st.stats.fails++;
            st.stats.failAt[g.s] = (st.stats.failAt[g.s] || 0) + 1;
            if (!st.stats.firstFail)
                st.stats.firstFail = g.s;
            for (const o of g.enemies)
                st.ev.push({ type: 'poof', x: o.x, y: o.y });
            g.enemies = [];
            g.marks = [];
            st.ev.push({ type: 'fail', s: g.s, wave: g.wave });
        }
    }
    function stepPhys(st, dt) {
        const g = st.stage, b = st.bomb;
        if (b.fuse > C.plantT)
            moveBomb(st, dt);
        else {
            const k = Math.min(1, dt * 22);
            b.x += (b.cx + 0.5 - b.x) * k;
            b.y += (b.cy + 0.5 - b.y) * k;
            if (b.hit > 0)
                b.hit -= dt;
        }
        b.fuse -= dt;
        if (b.fuse <= 0 && !blocked(st, b.cx, b.cy))
            explode(st);
        const sp = dt / C.stepT;
        for (const e of g.enemies) {
            if (e.hit > 0)
                e.hit -= dt;
            if (e.bonk > 0)
                e.bonk -= dt;
            e.born += dt;
            const dx = e.cx - e.x, dy = e.cy - e.y, d = Math.hypot(dx, dy);
            if (d <= sp) {
                e.x = e.cx;
                e.y = e.cy;
            }
            else {
                e.x += dx / d * sp;
                e.y += dy / d * sp;
            }
        }
    }
    function tickPowder(st, dt) {
        st.powderT += dt;
        while (st.powderT >= st.set.powderMin) {
            st.powderT -= st.set.powderMin;
            if (st.powder < powderCap(st)) {
                st.powder++;
                st.ev.push({ type: 'tick' });
            }
        }
    }
    function step(st, dt) {
        st.t += dt;
        const g = st.stage;
        tickPowder(st, dt);
        stepAutoPack(st, dt);
        if (g.phase === 'intro') {
            g.phaseT -= dt;
            if (g.phaseT <= 0) {
                g.phase = 'play';
                nextWave(st);
            }
        }
        else if (g.phase === 'play') {
            stepPhys(st, dt);
            if (g.phase === 'play' && g.spawned >= g.need && !g.marks.length && !g.enemies.length) {
                if (g.wave >= C.waves) {
                    g.phase = 'clear';
                    g.phaseT = 1.4;
                    st.stats.clears++;
                    const first = !st.cleared[g.s];
                    st.cleared[g.s] = true;
                    const bundle = first ? st.set.firstClear + 4 * g.world : 0;
                    st.powder += bundle;
                    st.ev.push({ type: 'clear', s: g.s, first, bundle });
                    if (g.s + 1 === st.set.autoAt && st.set.autoAt <= LAST && first)
                        st.ev.push({ type: 'autounlock' });
                    if (g.s === LAST && first)
                        st.ev.push({ type: 'sliceEnd' });
                }
                else
                    nextWave(st);
            }
        }
        else {
            moveBomb(st, dt);
            g.phaseT -= dt;
            if (g.phaseT <= 0) {
                if (g.phase === 'clear')
                    startStage(st, Math.min(LAST, g.s + 1));
                else {
                    g.phase = 'play';
                    retryWave(st);
                }
            }
        }
    }
    function powderCap(st) { return Math.round(st.set.powderCapH * 3600 / st.set.powderMin); }
    function rollRarity(st) {
        const o = ODDS[Math.min(ODDS.length - 1, st.ws.lv - 1)];
        let r = st.rng() * 100;
        for (let i = 0; i < o.length; i++) {
            if (r < o[i])
                return i;
            r -= o[i];
        }
        return 0;
    }
    function packLevel(st) { const P = 1 + Math.floor((st.best - 1) * 0.8); return Math.max(1, P - 2 + Math.floor(st.rng() * 5)); }
    function reels(st, lv) { return REELS[Math.min(REELS.length - 1, (lv || st.ws.lv) - 1)]; }
    function rollItem(st) {
        st.packs++;
        let slot;
        const rarity = rollRarity(st);
        if (st.packs === 1)
            slot = 'fuse';
        else if (st.packs === 2)
            slot = 'cap';
        else
            slot = st.rng() < st.set.shellChance ? 'shell' : PART_SLOTS[Math.floor(st.rng() * PART_SLOTS.length)];
        return makePart(st, slot, rarity, slot === 'shell' ? 0 : packLevel(st));
    }
    function better(st, a, b) { return a.slot === 'shell' ? hitsHere(st, a) > hitsHere(st, b) + 1e-9 : a.pw > b.pw; }
    function busy(st) { return !!(st.pending || st.queue.length || st.gift); }
    function pull(st, auto) {
        if (busy(st) || st.powder < 1)
            return null;
        const n = Math.min(reels(st), Math.floor(st.powder));
        const items = [];
        for (let i = 0; i < n; i++) {
            st.powder -= 1;
            items.push(rollItem(st));
        }
        st.pulls++;
        const best = {};
        for (const p of items)
            if (isUpgrade(st, p) && (!best[p.slot] || better(st, p, best[p.slot])))
                best[p.slot] = p;
        const out = [];
        for (const p of items) {
            if (best[p.slot] === p) {
                st.queue.push(p);
                out.push({ part: p, fate: 'keep' });
                continue;
            }
            const c0 = st.coins;
            if (p.slot === 'shell') {
                const kept = shelve(st, p, 'pull');
                out.push({ part: p, fate: kept ? 'rack' : 'sell', n: st.coins - c0 });
            }
            else {
                st.coins += sellValue(p);
                st.stats.sells++;
                out.push({ part: p, fate: 'sell', n: st.coins - c0 });
            }
        }
        st.ev.push({ type: 'pull', items: out, auto: !!auto });
        if (st.packs >= st.set.wsAfter && !st.ws.open) {
            st.ws.open = true;
            st.ev.push({ type: 'wsunlock' });
        }
        nextCard(st);
        return out;
    }
    function pack(st, auto) { const r = pull(st, auto); return r ? r[0].part : null; }
    function nextCard(st) {
        if (st.pending || !st.queue.length)
            return;
        const p = st.queue.shift();
        if (p.slot !== 'shell' && !isUpgrade(st, p) && !p.gift) {
            st.coins += sellValue(p);
            st.ev.push({ type: 'sell', part: p, n: sellValue(p), quiet: true });
            return nextCard(st);
        }
        st.pending = p;
        st.from = p.gift != null ? 'gift' : 'pack';
        st.ev.push({ type: 'card', part: p });
    }
    function claimGift(st) {
        const g = st.gift;
        if (!g)
            return null;
        st.gift = null;
        st.gifts[g.gift] = true;
        st.queue.unshift(g);
        nextCard(st);
        return g;
    }
    function isUpgrade(st, p) {
        if (p.slot === 'shell')
            return hitsHere(st, p) > hitsHere(st) + 0.05;
        const old = st.eq[p.slot];
        return !old || p.pw > old.pw;
    }
    function shelve(st, sh, why) {
        const cur = st.rack[sh.pattern];
        if (!cur || sh.rarity >= cur.rarity) {
            st.rack[sh.pattern] = sh;
            st.ev.push({ type: 'shelve', part: sh, why });
            return true;
        }
        st.coins += sellValue(sh);
        return false;
    }
    function equip(st) {
        const p = st.pending;
        if (!p)
            return;
        const old = st.eq[p.slot];
        const lv0 = lv(st);
        if (p.slot === 'shell') {
            if (st.from === 'rack') {
                st.rack[p.pattern] = null;
                st.stats.swaps++;
            }
            else if (st.rack[p.pattern] && st.rack[p.pattern].rarity <= p.rarity)
                st.rack[p.pattern] = null;
            if (old && old.pattern === p.pattern && old.rarity <= p.rarity)
                st.coins += sellValue(old);
            else if (old)
                shelve(st, old, 'old');
        }
        else if (old)
            st.coins += sellValue(old);
        delete p.gift;
        st.eq[p.slot] = p;
        st.pending = null;
        st.stats.equips++;
        if (p.slot !== 'shell') {
            const add = p.stat === 'hp' ? p.pw - (old ? old.pw : 0) : 0;
            if (add > 0)
                st.bomb.hp += add;
            st.bomb.hp = Math.min(st.bomb.hp, maxHp(st));
        }
        st.ev.push({ type: 'equip', part: p, old, from: st.from, lv0, lv1: lv(st) });
        st.from = null;
        nextCard(st);
        if (!st.pending)
            resumeAuto(st);
    }
    function sell(st) {
        const p = st.pending;
        if (!p)
            return;
        if (st.from === 'rack') {
            st.pending = null;
            st.from = null;
            st.ev.push({ type: 'rackback' });
            return;
        }
        if (st.from === 'gift') {
            delete p.gift;
            shelve(st, p, 'gift');
            st.pending = null;
            st.from = null;
            nextCard(st);
            if (!st.pending)
                resumeAuto(st);
            return;
        }
        const v = sellValue(p);
        st.coins += v;
        st.pending = null;
        st.from = null;
        st.stats.sells++;
        st.ev.push({ type: 'sell', part: p, n: v });
        nextCard(st);
        if (!st.pending)
            resumeAuto(st);
    }
    function rackBest(st) {
        let best = null, bh = -1;
        for (const k of PATTERN_KEYS) {
            const s = st.rack[k];
            if (!s)
                continue;
            const h = hitsHere(st, s);
            if (h > bh) {
                bh = h;
                best = s;
            }
        }
        return best;
    }
    function rackAlert(st) { const b = rackBest(st); return !!b && hitsHere(st, b) > hitsHere(st) + 0.05; }
    function openRack(st) {
        if (busy(st))
            return null;
        const b = rackBest(st);
        if (!b)
            return null;
        st.pending = b;
        st.from = 'rack';
        st.ev.push({ type: 'rackopen', part: b });
        return b;
    }
    function autoUnlocked(st) { return st.best >= st.set.autoAt; }
    function stepAutoPack(st, dt) {
        const a = st.autoPack;
        if (!a.on || !autoUnlocked(st) || busy(st))
            return;
        a.timer -= dt;
        if (a.timer > 0)
            return;
        a.timer = 1.2;
        if (st.powder < 1) {
            a.on = false;
            st.ev.push({ type: 'autostop', why: 'powder' });
            return;
        }
        pull(st, true);
        if (st.pending) {
            a.on = false;
            a.stopped = st.set.autoResume ? 'resume' : 'stop';
            st.ev.push({ type: 'autostop', why: 'find', part: st.pending });
        }
    }
    function resumeAuto(st) { if (st.autoPack.stopped === 'resume') {
        st.autoPack.on = true;
        st.autoPack.timer = 1.8;
    } st.autoPack.stopped = null; }
    function wsCost(st) { const u = UPGRADE[st.ws.lv - 1]; return u == null ? null : u; }
    function wsUpgrade(st) {
        const c = wsCost(st);
        if (c == null || !st.ws.open || st.coins < c)
            return false;
        st.coins -= c;
        st.ws.lv++;
        const r0 = reels(st, st.ws.lv - 1), r1 = reels(st);
        st.ev.push({ type: 'wsdone', lv: st.ws.lv, reels: r1, newReel: r1 > r0 });
        return true;
    }
    function offline(st, secs) {
        if (secs < 600)
            return null;
        const used = Math.min(secs, st.set.powderCapH * 3600);
        const room = Math.max(0, powderCap(st) - st.powder);
        const powder = Math.min(Math.floor(used / st.set.powderMin), room);
        const coins = Math.floor(used / 60 * 4 * C.coinKill * Math.pow(C.coinGrow, st.best - 1));
        return { secs, used, powder, coins };
    }
    function claimOffline(st, r) {
        const p = Math.max(0, Math.min(r.powder, powderCap(st) - st.powder));
        st.powder += p;
        st.coins += r.coins;
        return p;
    }
    function save(st) {
        return { v: 3, powder: st.powder, coins: st.coins, best: st.best, s: st.stage.s, ws: st.ws, eq: st.eq, rack: st.rack, nextId: st.nextId,
            set: st.set, packs: st.packs, pulls: st.pulls, cleared: st.cleared, gifts: st.gifts, gift: st.gift, powderT: st.powderT, auto: st.autoPack.on,
            pending: st.pending, from: st.from, queue: st.queue, stopped: st.autoPack.stopped };
    }
    function load(d, opts) {
        if (!d || (d.v !== 2 && d.v !== 3))
            return null;
        const set = Object.assign({}, d.set);
        if (d.v === 2)
            set.wsAfter = DEFAULTS.wsAfter;
        if (set.autoAt === 16)
            set.autoAt = LAST + 1;
        const st = create(Object.assign({}, opts, { settings: set }));
        Object.assign(st, { powder: d.powder, coins: d.coins, best: d.best, nextId: d.nextId || 100, packs: d.packs || 0, pulls: d.pulls || d.packs || 0, cleared: d.cleared || {}, gifts: d.gifts || {}, powderT: d.powderT || 0 });
        if (d.v === 2 && (d.xGiven || d.eq.shell.pattern === 'x' || (d.rack && d.rack.x)))
            st.gifts[1] = true;
        st.eq = d.eq;
        st.rack = d.rack || {};
        st.ws = d.ws;
        st.queue = d.queue || [];
        if (st.packs >= st.set.wsAfter)
            st.ws.open = true;
        st.autoPack.on = !!d.auto && autoUnlocked(st);
        if (d.pending) {
            st.pending = d.pending;
            st.from = d.from || 'pack';
            st.autoPack.stopped = d.stopped || null;
        }
        st.stage = null;
        st.gift = d.gift || null;
        startStage(st, d.s || 1);
        if (st.stage.world > 0)
            for (let w = 1; w < st.stage.world; w++)
                if (!st.gifts[w] && !st.gift) {
                    st.gifts[w] = true;
                }
        st.ev = [];
        return st;
    }
    function botStep(st, kind) {
        if (st.gift && !st.pending) {
            claimGift(st);
            return 'gift';
        }
        if (st.pending) {
            const p = st.pending, old = st.eq[p.slot];
            let take;
            if (kind === 'good')
                take = isUpgrade(st, p);
            else
                take = p.slot === 'shell' ? (st.from !== 'rack' && (p.rarity > old.rarity || st.from === 'gift')) : (!old || p.pw > old.pw);
            if (take)
                equip(st);
            else
                sell(st);
            return 'card';
        }
        if (kind === 'good' && rackAlert(st)) {
            openRack(st);
            return 'rack';
        }
        const c = wsCost(st);
        if (st.ws.open && c != null && st.coins >= c * (kind === 'good' ? 1 : 2.5)) {
            wsUpgrade(st);
            return 'ws';
        }
        if (autoUnlocked(st)) {
            if (!st.autoPack.on && st.powder >= 1) {
                st.autoPack.on = true;
                st.autoPack.timer = 0;
            }
            return 'auto';
        }
        if (st.powder >= 1) {
            pull(st);
            return 'pack';
        }
        return null;
    }
    const api = { N, L, WORLDS, LAST, PATTERNS, PATTERN_KEYS, RARITY, ODDS, UPGRADE, REELS, SLOTS, SLOT, PART_SLOTS, DEFAULTS, C,
        create, step, tickPowder, pack, pull, reels, busy, claimGift, equip, sell, openRack, rackBest, rackAlert, wsCost, wsUpgrade, offline, claimOffline, save, load, botStep,
        blast, maxHp, lv, hitsHere, hitsAvg, shellHits, flame, cellsFor, stageName, layoutKey, worldOf, stageInWorld, sellValue,
        autoUnlocked, isUpgrade, partPower, powderCap, enemyHp, enemyAtk, waveSize };
    if (typeof module !== 'undefined' && module.exports)
        module.exports = api;
    else
        root.BBCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
