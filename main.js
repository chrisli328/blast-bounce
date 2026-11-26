(() => {
    'use strict';
    const Core = window.BBCore;
    const QA = window.__PROTO_QA || null;
    const params = new URLSearchParams(location.search);
    const MANUAL = params.get('manual') === '1';
    const SEED = params.get('seed');
    const SAVE_KEY = 'blast-bounce-idle-v3', TUT_KEY = 'blast-bounce-idle-tut-v3', PREF_KEY = 'blast-bounce-idle-prefs';
    const QA_LIMIT = 840, QA_SPEED = 4, QA_GAP = 1.2;
    const CELL = 40, N = Core.N, DPR = 2;
    const $ = id => document.getElementById(id);
    const app = $('app');
    if (QA)
        document.documentElement.classList.add('qa');
    const ASSETS = ['stone', 'crate', 'skull', 'bomb', 'bomb_hot', 'bomb_broken', 'enemy', 'boss', 'fire', 'burst', 'pouch', 'coin', 'debris', 'peg', 'hitspark', 'dust',
        'fuse_1', 'fuse_2', 'fuse_3', 'shell_1', 'shell_2', 'shell_3', 'core_1', 'core_2', 'core_3',
        'spark_1', 'spark_2', 'cap_1', 'cap_2', 'fins_1', 'fins_2', 'ring_1', 'ring_2', 'band_1', 'band_2', 'charm_1', 'charm_2',
        'body_hot', 'tile_grey', 'tile_green', 'tile_blue', 'tile_purple', 'tile_orange', 'tile_red', 'slot_tall', 'btn_wood', 'btn_slate',
        'ico_repeat', 'ico_shop', 'ribbon_new', 'tab_equipped', 'btn_yellow', 'btn_red', 'btn_blue', 'panel', 'chev_yellow', 'chev_grey',
        'chev_done', 'gear', 'avatar', 'lock', 'bottom_bg', 'heart', 'hand', 'alert', 'clock',
        'body_iron', 'body_silver', 'body_gold', 'fire_blue', 'fire_purple', 'fire_gold', 'fire_red', 'burst_blue', 'burst_purple', 'burst_gold', 'burst_red',
        'floor_ice1', 'floor_ice2', 'peg_ice', 'crate_ice', 'slime_ice', 'boss_ice', 'dust_snow',
        'floor_lava1', 'floor_lava2', 'obsidian', 'crate_lava', 'slime_lava', 'boss_lava', 'dust_smoke', 'lava_pool',
        'cab_1', 'cab_2', 'cab_3', 'cab_4', 'cab_5'];
    for (const k of ['cross', 'x', 'row', 'col'])
        ASSETS.push('mark_' + k + '_o', 'mark_' + k + '_p');
    for (const k of ['fins', 'band', 'cap', 'fuse', 'plug', 'ring', 'charm', 'core'])
        ASSETS.push('b_' + k + '_1', 'b_' + k + '_2', 'b_' + k + '_3');
    const IMG = {};
    const A = n => 'assets/' + n + '.png';
    const CSS_IMG = ['panel', 'bottom_bg', 'btn_wood', 'btn_slate', 'tile_green'];
    function loadAll() {
        return Promise.all(ASSETS.map(n => new Promise(res => {
            const im = new Image();
            let tries = 0;
            im.onload = () => { if (CSS_IMG.includes(n))
                document.documentElement.style.setProperty('--u-' + n, `url("${im.src}#ok")`); res(); };
            im.onerror = () => { if (++tries > 2)
                return res(); setTimeout(() => { im.src = A(n) + '?retry=' + tries; }, 400 * tries); };
            im.src = A(n);
            IMG[n] = im;
        })));
    }
    const retryImg = (t) => {
        const k = +(t.dataset.retry || 0);
        if (k >= 2 || !/assets\//.test(t.src))
            return;
        t.dataset.retry = k + 1;
        setTimeout(() => { t.src = t.src.split('?')[0] + '?retry=' + (k + 1); }, 400 * (k + 1));
    };
    addEventListener('error', (e) => { if (e.target instanceof HTMLImageElement)
        retryImg(e.target); }, true);
    for (const t of document.images)
        if (t.complete && !t.naturalWidth)
            retryImg(t);
    const prefs = (() => { try {
        return JSON.parse(localStorage.getItem(PREF_KEY) || '{}');
    }
    catch (e) {
        return {};
    } })();
    function savePrefs() { try {
        localStorage.setItem(PREF_KEY, JSON.stringify(prefs));
    }
    catch (e) { } }
    if (prefs.sound == null)
        prefs.sound = true;
    const SND = (() => {
        let ac = null, master = null, noiseBuf = null;
        const lastT = {};
        function ensure() {
            if (QA)
                return;
            if (!ac) {
                try {
                    ac = new (window.AudioContext || window.webkitAudioContext)();
                    master = ac.createGain();
                    master.gain.value = 0.45;
                    master.connect(ac.destination);
                }
                catch (e) {
                    ac = null;
                }
            }
            if (ac && ac.state === 'suspended')
                ac.resume();
        }
        function env(g, t0, a, d, peak) { g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(peak, t0 + a); g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d); }
        function tone(type, f0, f1, dur, vol, delay) {
            const t0 = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
            o.type = type;
            o.frequency.setValueAtTime(f0, t0);
            if (f1)
                o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
            env(g, t0, 0.005, dur, vol);
            o.connect(g);
            g.connect(master);
            o.start(t0);
            o.stop(t0 + dur + 0.05);
        }
        function noise(dur, vol, f0, f1, delay) {
            if (!noiseBuf) {
                noiseBuf = ac.createBuffer(1, ac.sampleRate * 0.6, ac.sampleRate);
                const d = noiseBuf.getChannelData(0);
                for (let i = 0; i < d.length; i++)
                    d[i] = Math.random() * 2 - 1;
            }
            const t0 = ac.currentTime + (delay || 0), s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
            s.buffer = noiseBuf;
            f.type = 'lowpass';
            f.frequency.setValueAtTime(f0, t0);
            f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
            env(g, t0, 0.004, dur, vol);
            s.connect(f);
            f.connect(g);
            g.connect(master);
            s.start(t0);
            s.stop(t0 + dur + 0.05);
        }
        const defs = {
            boom: () => { noise(0.26, 0.42, 1600 + Math.random() * 600, 110); tone('sine', 110 + Math.random() * 20, 45, 0.22, 0.32); },
            hit: () => tone('square', 520, 360, 0.06, 0.06),
            kill: () => tone('triangle', 480, 1150, 0.12, 0.16),
            coin: () => { tone('square', 1320, 0, 0.05, 0.045); tone('square', 1760, 0, 0.08, 0.045, 0.05); },
            clang: () => { tone('square', 880, 850, 0.16, 0.09); tone('triangle', 1320, 1290, 0.24, 0.08); tone('sine', 2637, 2600, 0.3, 0.04); noise(0.04, 0.25, 6000, 2000); },
            equip: () => [523, 659, 784].forEach((f, i) => tone('triangle', f, 0, 0.12, 0.14, i * 0.06)),
            sell: () => { tone('sine', 300, 170, 0.12, 0.18); tone('square', 1320, 0, 0.05, 0.04, 0.05); },
            bite: () => { tone('sine', 150, 48, 0.24, 0.5); noise(0.12, 0.3, 900, 200); },
            fail: () => tone('sawtooth', 420, 100, 0.6, 0.12),
            clear: () => [523, 659, 784, 1047].forEach((f, i) => tone('square', f, 0, 0.15, 0.07, i * 0.09)),
            click: () => tone('square', 900, 0, 0.03, 0.05),
            tick: () => tone('sine', 1500, 0, 0.06, 0.04),
            up: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, 0, 0.14, 0.12, i * 0.05)),
            no: () => tone('square', 180, 140, 0.12, 0.08),
            spawn: () => tone('triangle', 260, 180, 0.08, 0.05),
            lever: () => { noise(0.06, 0.22, 3200, 500); tone('square', 210, 110, 0.1, 0.08); tone('triangle', 900, 700, 0.05, 0.05, 0.12); },
            rtick: () => tone('square', 1900, 0, 0.012, 0.02),
            reel: () => { tone('square', 340, 170, 0.07, 0.1); noise(0.03, 0.16, 2600, 600); },
            tease: k => tone('triangle', 520 * Math.pow(1.07, Math.min(14, k || 0)), 0, 0.07, 0.1),
            jackpot: r => { [523, 659, 784, 1047, 1319, 1568, 2093].slice(0, 2 + r).forEach((f, i) => tone('square', f, 0, 0.16, 0.07, i * 0.07)); tone('triangle', 1047, 2093, 0.5, 0.06, (2 + r) * 0.07); },
            better: () => [659, 988].forEach((f, i) => tone('triangle', f, 0, 0.12, 0.13, i * 0.07)),
            tok: () => { tone('sine', 360 + Math.random() * 90, 220, 0.05, 0.08); noise(0.025, 0.08, 2400, 700); },
            wood: () => { tone('triangle', 230 + Math.random() * 40, 150, 0.06, 0.09); noise(0.03, 0.1, 1500, 400); },
            bonk: () => tone('sine', 280, 560, 0.09, 0.08),
            beat: () => { tone('sine', 70, 45, 0.12, 0.35); tone('sine', 62, 40, 0.14, 0.28, 0.18); },
        };
        function play(n, a) {
            if (!prefs.sound || !ac || QA)
                return;
            const now = ac.currentTime;
            if (lastT[n] && now - lastT[n] < 0.06)
                return;
            lastT[n] = now;
            try {
                defs[n](a);
            }
            catch (e) { }
        }
        return { ensure, play };
    })();
    addEventListener('pointerdown', () => SND.ensure(), { passive: true });
    function fmt(n) {
        n = Math.floor(n);
        if (n < 10000)
            return String(n);
        if (n < 1e6)
            return (n / 1000).toFixed(n < 1e5 ? 1 : 0).replace(/\.0$/, '') + 'k';
        return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
    }
    function fmtTime(s) {
        s = Math.max(0, Math.ceil(s));
        const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
        return h ? h + 'h ' + m + 'm' : m + ':' + String(x).padStart(2, '0');
    }
    const SLOT_NAME = Object.fromEntries(Core.SLOTS.map(s => [s.id, s.name]));
    function partName(p) { return p.slot === 'shell' ? Core.PATTERNS[p.pattern].name + ' Shell' : SLOT_NAME[p.slot]; }
    const PART_ART = { fuse: 'fuse', core: 'core', spark: 'plug', cap: 'cap', fins: 'fins', ring: 'ring', band: 'band', charm: 'charm' };
    function tierOf(r) { return r >= 4 ? 3 : r >= 2 ? 2 : 1; }
    function partIcon(p) { return p.slot === 'shell' ? null : 'b_' + PART_ART[p.slot] + '_' + tierOf(p.rarity); }
    const shellCache = {};
    function shellCanvas(p) {
        const k = bodyOf(p.rarity) + markOf(p);
        if (shellCache[k])
            return shellCache[k];
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 128;
        const x = c.getContext('2d');
        const b = IMG[bodyOf(p.rarity)], m = IMG[markOf(p)];
        if (!b || !b.naturalWidth || !m || !m.naturalWidth)
            return c;
        x.drawImage(b, 4, 4, 120, 120 * b.naturalHeight / b.naturalWidth);
        const w = 50 * Math.min(1, m.naturalWidth / m.naturalHeight * 1.4), h = w * m.naturalHeight / m.naturalWidth;
        x.drawImage(m, 64 - w / 2, 58 - h / 2, w, h);
        return (shellCache[k] = c);
    }
    const shellUrl = {};
    function iconSrc(p) {
        if (p.slot !== 'shell')
            return A(partIcon(p));
        const k = bodyOf(p.rarity) + markOf(p);
        return shellUrl[k] || (shellUrl[k] = shellCanvas(p).toDataURL());
    }
    function iconImg(p) { return p.slot === 'shell' ? shellCanvas(p) : IMG[partIcon(p)]; }
    function bodyOf(r) { return r >= 4 ? 'body_gold' : r >= 2 ? 'body_silver' : 'body_iron'; }
    function markOf(p) { return 'mark_' + p.pattern + (p.rarity >= 3 ? '_p' : '_o'); }
    const FIRE = ['fire', 'fire', 'fire_blue', 'fire_purple', 'fire_gold', 'fire_red'], BURST = ['burst', 'burst', 'burst_blue', 'burst_purple', 'burst_gold', 'burst_red'];
    const THEME = {
        sand: { stone: 'stone', crate: 'crate', slime: 'enemy', boss: 'boss', dust: 'dust', bulb: '255,190,70' },
        ice: { stone: 'peg_ice', crate: 'crate_ice', slime: 'slime_ice', boss: 'boss_ice', dust: 'dust_snow', bulb: '130,225,255', floor: ['floor_ice1', 'floor_ice2'] },
        lava: { stone: 'obsidian', crate: 'crate_lava', slime: 'slime_lava', boss: 'boss_lava', dust: 'dust_smoke', bulb: '255,120,50', floor: ['floor_lava1', 'floor_lava2'] },
    };
    const themeOf = w => THEME[Core.WORLDS[w].theme] || THEME.sand;
    function tileOf(r) { return 'tile_' + Core.RARITY[r].tile; }
    function statWord(stat) { return stat === 'hp' ? 'HP' : 'Blast'; }
    function rarColor(r) { return r === 0 ? '#5d564c' : Core.RARITY[r].color; }
    function miniGrid(el, pat, r) {
        let h = '';
        const on = new Set(Core.cellsFor(Array.from({ length: N }, () => Array(N).fill(0)), null, pat, r, 4, 4).map(([x, y]) => x + ',' + y));
        for (let y = 0; y < N; y++)
            for (let x = 0; x < N; x++)
                h += `<i class="${x === 4 && y === 4 ? 'c' : on.has(x + ',' + y) ? 'on' : ''}"></i>`;
        el.innerHTML = h;
    }
    function anim(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
    let toastT = 0;
    function toast(msg, secs) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); t.classList.toggle('hi', !!(st && st.pending)); toastT = secs || 2.4; }
    function floatText(txt, x, y, color, size, cls, key, hold) {
        if (key) {
            const old = $('floatLayer').querySelector(`[data-k="${key}"]`);
            if (old) {
                if (old.dataset.hold)
                    return;
                old.remove();
            }
        }
        const d = document.createElement('div');
        d.className = 'float ol' + (cls ? ' ' + cls : '');
        d.textContent = txt;
        if (key)
            d.dataset.k = key;
        if (hold)
            d.dataset.hold = '1';
        d.style.left = x + 'px';
        d.style.top = y + 'px';
        if (color)
            d.style.color = color;
        if (size)
            d.style.fontSize = size + 'px';
        $('floatLayer').appendChild(d);
        setTimeout(() => d.remove(), 1000);
    }
    function rectIn(el) {
        const a = app.getBoundingClientRect(), r = el.getBoundingClientRect(), s = a.width / 390;
        return { x: (r.left - a.left) / s, y: (r.top - a.top) / s, w: r.width / s, h: r.height / s };
    }
    function seeded(n) { let s = (Number(n) >>> 0) || 7; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
    const RNG = SEED != null ? seeded(SEED) : Math.random;
    let st = null;
    function readSave() { try {
        return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
    }
    catch (e) {
        return null;
    } }
    function writeSave() {
        if (QA || !st)
            return;
        const d = Core.save(st);
        d.t = st.t;
        d.ended = ended;
        d.lastSeen = hiddenAt || Date.now();
        d.away = awayOffer;
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify(d));
        }
        catch (e) { }
    }
    let ended = false;
    let awayOffer = 0;
    let hiddenAt = 0;
    let ctx = $('arena').getContext('2d');
    const fctx = $('fx').getContext('2d');
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    fctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const fx = { later: [], fires: [], bursts: [], debris: [], nums: [], lunges: [], drops: [], flyers: [], shake: 0, shakeK: 2, seen: new Map(), squash: 0, sqAx: 'y', lvPunch: 0, failGlow: 0, lastOpen: null,
        wig: new Map(), puffs: [], rings: [], sparks: [], mburst: null, roll: 0, bpx: null, bpy: null, hitstop: 0 };
    let vt = 0;
    const inflight = { powder: 0, coin: 0 };
    let speed = QA ? QA_SPEED : (+params.get('speed') || 1);
    let qaDone = false, botT = 0, idleT = 0;
    const ARENA = { x: 15, y: 125 };
    const tintCache = {};
    function tinted(name, color) {
        const k = name + color;
        if (tintCache[k])
            return tintCache[k];
        const im = IMG[name];
        if (!im || !im.naturalWidth)
            return null;
        const c = document.createElement('canvas');
        c.width = im.naturalWidth;
        c.height = im.naturalHeight;
        const x = c.getContext('2d');
        x.drawImage(im, 0, 0);
        x.globalCompositeOperation = 'source-atop';
        x.fillStyle = color;
        x.fillRect(0, 0, c.width, c.height);
        return (tintCache[k] = c);
    }
    const slotEls = {};
    (function buildSlots() {
        const box = $('slots');
        const small = Core.SLOTS.filter(s => s.id !== 'shell');
        small.forEach((s, i) => {
            const b = document.createElement('button');
            b.className = 'slot empty';
            b.style.left = (96 + (i % 4) * 72) + 'px';
            b.style.top = (508 + Math.floor(i / 4) * 74) + 'px';
            b.innerHTML = `<img class="bg" src="${A('tile_grey')}" alt=""><div class="lab ols">${s.name}</div><img class="ico" src="${A('b_' + PART_ART[s.id] + '_1')}" alt=""><div class="lv ols">-</div><img class="st" src="${A(s.stat === 'hp' ? 'heart' : 'fire')}" alt=""><div class="nw ol">NEW</div>`;
            b.onclick = () => { b.classList.remove('isnew'); showSlotInfo(s.id); };
            box.appendChild(b);
            slotEls[s.id] = b;
        });
        slotEls.shell = $('shellSlot');
    })();
    function showSlotInfo(id) {
        SND.play('click');
        const p = st.eq[id];
        if (!p) {
            toast(SLOT_NAME[id] + ': empty. Pull the slot machine for parts');
            return;
        }
        toast(`${partName(p)}  ${Core.RARITY[p.rarity].name}  Lv.${p.lv}  +${fmt(p.pw)} ${statWord(p.stat)}`);
    }
    const last = {};
    function setText(id, v) { if (last[id] !== v) {
        last[id] = v;
        $(id).textContent = v;
    } }
    let lastLV = null;
    function renderHud() {
        const g = st.stage, b = st.bomb;
        const lv = Core.lv(st);
        if (lastLV !== null && lv !== lastLV) {
            anim($('lv'), 'punch');
            if (lv > lastLV) {
                $('lvUp').classList.add('on');
                fx.lvUpT = 2.6;
            }
            else
                floatText(fmt(lv - lastLV), 168, 40, '#ff7a6b');
            fx.lvPunch = 0.45;
        }
        if (fx.lvUpT > 0 && (fx.lvUpT -= 1 / 60) <= 0)
            $('lvUp').classList.remove('on');
        lastLV = lv;
        setText('lv', 'LV.' + fmt(lv));
        setText('coins', fmt(Math.max(0, st.coins - inflight.coin)));
        const pw = Math.max(0, st.powder - inflight.powder);
        setText('powder', fmt(pw));
        setText('slotN', fmt(pw));
        setText('slotClk', st.powder >= Core.powderCap(st) ? 'Full' : '+1 in ' + fmtTime(st.set.powderMin - st.powderT));
        setText('stageName', 'Stage ' + Core.stageName(g.s));
        const lt = Core.WORLDS[g.world].name + (fx.retry ? '|' + fx.retry : '');
        if (last.lt !== lt) {
            last.lt = lt;
            $('layoutTag').innerHTML = Core.WORLDS[g.world].name + (fx.retry ? ` <b class="rt">retry wave ${fx.retry}</b>` : '');
        }
        const mh = Core.maxHp(st), hp = Math.max(0, Math.ceil(b.hp)), hk = hp + '/' + mh;
        if (last.hp !== hk) {
            last.hp = hk;
            $('hpBar').style.width = (100 * hp / mh).toFixed(1) + '%';
            $('hpBar').classList.toggle('low', hp / mh < 0.35);
            const danger = hp > 0 && hp / mh < 0.35;
            $('danger').classList.toggle('on', danger);
            $('hpWrap').classList.toggle('low', danger);
            $('hpTxt').textContent = fmt(hp) + '/' + fmt(mh);
            if (hp >= mh && fx.biteT > 0) {
                fx.biteT = 0;
                $('biteTag').classList.remove('on');
            }
        }
        const chev = g.wave + '|' + g.phase;
        if (last.chev !== chev) {
            last.chev = chev;
            let h = '';
            for (let w = 1; w <= Core.C.waves; w++) {
                const done = w < g.wave || g.phase === 'clear';
                h += `<img src="${A(done ? 'chev_done' : w === g.wave ? 'chev_yellow' : 'chev_grey')}" alt="">`;
            }
            $('chevs').innerHTML = h;
        }
        for (const s of Core.SLOTS) {
            const p = st.eq[s.id], el = slotEls[s.id];
            const key = p ? p.id + ':' + g.key : 'none';
            if (el._k === key)
                continue;
            el._k = key;
            if (s.id === 'shell') {
                el.querySelector('.ico').src = iconSrc(p);
                el.querySelector('.lvt').textContent = Core.PATTERNS[p.pattern].name;
                el.querySelector('.rim').style.setProperty('--rc', Core.RARITY[p.rarity].color);
                miniGrid(el.querySelector('.mini'), p.pattern, Core.flame(p.pattern, p.rarity));
            }
            else {
                el.classList.toggle('empty', !p);
                el.querySelector('.bg').src = A(p ? tileOf(p.rarity) : 'tile_grey');
                el.querySelector('.ico').src = p ? iconSrc(p) : A('b_' + PART_ART[s.id] + '_1');
                el.querySelector('.lv').textContent = p ? 'Lv.' + p.lv : '-';
            }
        }
        $('rackDot').classList.toggle('on', !st.pending && Core.rackAlert(st));
        const th = Core.WORLDS[st.stage.world].theme;
        if (worldPending == null && app.dataset.w !== th)
            app.dataset.w = th;
        const n = Core.reels(st);
        if (n !== cab.n)
            layoutCab(n);
        setText('wsLv', 'Lv.' + st.ws.lv);
        const c = Core.wsCost(st);
        $('wsDot').classList.toggle('on', st.ws.open && c != null && st.coins >= c);
        const un = Core.autoUnlocked(st);
        $('autoLock').style.display = un ? 'none' : '';
        const held = !st.autoPack.on && st.autoPack.stopped === 'resume';
        $('autoBtn').classList.toggle('on', st.autoPack.on || held);
        $('autoBtn').classList.toggle('held', held);
        const glow = !st.pending && !spin.on && st.powder >= 1 && !st.autoPack.on && (fx.failGlow > 0 || idleT > 8);
        $('slotBtn').classList.toggle('hint', glow);
        if (openModal === 'mWs')
            renderWs();
    }
    let cardKey = null, cardAt = 0, cardHold = 450, findToast = null, lvTold = 0;
    const cardFresh = () => performance.now() - cardAt < cardHold;
    function rowHtml(p, kind, other) {
        const tag = kind === 'new' ? `<div class="tag new"><img src="${A('ribbon_new')}" alt=""><span class="ols">NEW!</span></div>`
            : kind === 'rack' ? `<div class="tag rack"><img src="${A('tab_equipped')}" alt=""><span>Saved</span></div>`
                : `<div class="tag"><img src="${A('tab_equipped')}" alt=""><span>Equipped</span></div>`;
        if (!p) {
            const w = statWord(other.stat);
            return tag + `<div class="tile"><img class="bg" src="${A('tile_grey')}" alt=""></div><div class="nm" style="color:#8a7a62">Empty slot</div><div class="bl">0 ${w} <span class="arw dn">▼</span></div>`;
        }
        const tile = `<div class="tile"><img class="bg" src="${A(tileOf(p.rarity))}" alt=""><img class="ico" src="${iconSrc(p)}" alt="">${p.slot === 'shell' ? '' : `<div class="lv ols">Lv.${p.lv}</div>`}</div>`;
        const nm = `<div class="nm" style="color:${rarColor(p.rarity)}">${partName(p)}</div>`;
        if (p.slot === 'shell') {
            const h = Core.hitsHere(st, p), oh = other ? Core.hitsHere(st, other) : 0;
            const arrow = h > oh + 0.05 ? '<span class="arw up">▲</span>' : h < oh - 0.05 ? '<span class="arw dn">▼</span>' : '';
            return tag + tile + nm + `<div class="bl">Tiles hit ${h.toFixed(1)} ${arrow}</div>`
                + `<div class="chip${Core.C.crit[p.rarity] ? ' two' : ''}">${Core.RARITY[p.rarity].name} &nbsp;Flame ${Core.flame(p.pattern, p.rarity)}${Core.C.crit[p.rarity] ? '<br>Crit ' + Math.round(Core.C.crit[p.rarity] * 100) + '% (x2 hit)' : ''}</div>`
                + `<div class="mg" data-pat="${p.pattern}" data-r="${Core.flame(p.pattern, p.rarity)}"></div>`
                + (kind === 'new' && p.rarity >= 1 ? `<div class="rstamp sh ol" style="--c:${rarColor(p.rarity)}">${Core.RARITY[p.rarity].name}!</div>` : '');
        }
        const op = other ? other.pw : 0;
        const arrow = p.pw > op ? '<span class="arw up">▲</span>' : p.pw < op ? '<span class="arw dn">▼</span>' : '';
        let chip = '';
        if (kind === 'new') {
            const d = p.pw - op;
            chip = `<div class="chip ${d > 0 ? 'good' : d < 0 ? 'bad' : ''}">LV ${d >= 0 ? '+' : ''}${fmt(d)}</div>`;
        }
        if (kind === 'new' && p.rarity >= 1)
            chip += `<div class="rstamp ol" style="--c:${rarColor(p.rarity)}">${Core.RARITY[p.rarity].name}!</div>`;
        return tag + tile + nm + `<div class="bl">${fmt(p.pw)} ${statWord(p.stat)} ${arrow}</div>` + chip;
    }
    function renderCard() {
        const p = cardHeld(st.pending) ? null : st.pending;
        const key = p ? p.id + ':' + st.stage.key + ':' + st.from : null;
        if (key === cardKey)
            return;
        cardKey = key;
        $('card').classList.toggle('on', !!p);
        $('card').classList.remove('rar');
        if (!p)
            return;
        document.querySelectorAll('.float.sm').forEach(d => d.remove());
        $('ribbon').classList.remove('on');
        cardAt = performance.now();
        cardHold = st.autoPack.stopped ? 800 : 450;
        if (findToast) {
            toast(findToast, 2.4);
            findToast = null;
        }
        if (!QA) {
            const cb = $('cardBtns');
            cb.classList.add('arm');
            clearTimeout(cb.armT);
            cb.armT = setTimeout(() => cb.classList.remove('arm'), cardHold);
        }
        const old = st.eq[p.slot], rack = st.from === 'rack', gift = st.from === 'gift';
        $('rowOld').innerHTML = rowHtml(old, 'old', p);
        $('rowNew').innerHTML = rowHtml(p, rack ? 'rack' : 'new', old);
        document.querySelectorAll('#card .mg').forEach(el => miniGrid(el, el.dataset.pat, +el.dataset.r));
        if (!rack && p.rarity >= 1) {
            $('card').style.setProperty('--c', rarColor(p.rarity));
            void $('card').offsetWidth;
            $('card').classList.add('rar');
        }
        const up = Core.isUpgrade(st, p);
        $('equipBtn').classList.toggle('rec', up || gift);
        $('sellBtn').classList.toggle('rec', !up && !rack && !gift);
        $('sellBtn').querySelector('img').src = A(rack || gift ? 'btn_blue' : 'btn_red');
        $('sellBtn').querySelector('span').innerHTML = rack ? 'Back' : gift ? 'Keep' : `Sell <small>+${fmt(Core.sellValue(p))}</small>`;
        $('cardHint').textContent = rack ? 'Saved shells stay saved. Back leaves it there.'
            : gift ? 'A gift for this world. Keep puts it with your saved shells.'
                : p.slot === 'shell' ? 'Shells add no LV. More tiles hit = more slimes per blast.'
                    : old ? 'Equip sells the old part for coins.' : 'Empty slot: equip it for free LV.';
    }
    const GEO = window.CAB_GEO;
    const rcv = $('reels'), rctx = rcv.getContext('2d');
    const cab = { n: 0, x: 140, y: 654, w: 67, h: 118 };
    const reels = [];
    const spin = { on: false, hold: false, t: 0, fast: false, revealAt: 0, flash: 0, flashColor: '#fff', best: 0, keep: false };
    const LEV = { knob: [30.5, 24.5], shaft: [53.5, 39.4], base: [91, 39.4] };
    function layoutCab(n) {
        const G = GEO[n];
        cab.n = n;
        cab.w = G.w;
        cab.h = G.h;
        const gw = G.w + 26;
        cab.x = Math.round(195 - gw / 2);
        cab.y = (G.wide ? 785 : 772) - G.h;
        const b = $('slotBtn');
        Object.assign(b.style, { left: cab.x + 'px', top: cab.y + 'px', width: gw + 'px', height: G.h + 'px' });
        const im = b.querySelector('.cab');
        im.src = A('cab_' + n);
        Object.assign(im.style, { width: G.w + 'px', height: G.h + 'px' });
        rcv.width = Math.round(G.w * DPR);
        rcv.height = Math.round(G.h * DPR);
        Object.assign(rcv.style, { width: G.w + 'px', height: G.h + 'px' });
        rctx.setTransform(DPR, 0, 0, DPR, 0, 0);
        const k = G.h / 132, lw = 30 * k;
        for (const [id, [top, h]] of [['levKnob', LEV.knob], ['levShaft', LEV.shaft], ['levBase', LEV.base]])
            Object.assign($(id).style, { left: (G.w - 4) + 'px', top: top * k + 'px', height: h * k + 'px', width: lw + 'px' });
        Object.assign(b.querySelector('.glow').style, { left: -24 + 'px', top: 4 + 'px', width: (G.w + 48) + 'px', height: (G.h + 4) + 'px' });
        $('app').classList.toggle('cabwide', !!G.wide);
        const ws = $('wsBtn'), au = $('autoBtn');
        if (G.wide) {
            const [sy, sh] = G.strip, top = cab.y + sy - 1, bh = Math.round(sh + 2), mw = n >= 5 ? 78 : 70, aw = n >= 5 ? 64 : 58, pad = 9;
            Object.assign(ws.style, { left: (cab.x + pad) + 'px', top: top + 'px', width: mw + 'px', height: bh + 'px' });
            Object.assign(au.style, { left: (cab.x + G.w - pad - aw) + 'px', top: top + 'px', width: aw + 'px', height: bh + 'px' });
            const l = pad + mw + 4, r = G.w - pad - aw - 4;
            Object.assign($('slotInfo').style, { left: l + 'px', top: (sy + (sh - 19) / 2) + 'px', width: (r - l) + 'px' });
        }
        else {
            for (const el of [ws, au])
                for (const k of ['left', 'top', 'width', 'height'])
                    el.style[k] = '';
            Object.assign($('slotInfo').style, { left: (G.w / 2 - 75) + 'px', top: (G.h - 13) + 'px', width: '' });
        }
        while (reels.length < n)
            reels.push({ pos: 0, done: true, stopT: null, from: 0, to: 0, item: null, prev: null, prevK: null, flash: 0, stamp: 0, glow: 0, tease: false, idle: true });
        for (let i = 0; i < n; i++)
            reels[i].i = i;
    }
    function hash(k, r) { const v = Math.sin(k * 12.9898 + r * 78.233) * 43758.5453; return v - Math.floor(v); }
    const ALL_SLOTS = Core.SLOTS.map(s => s.id);
    function randPart(r, k) {
        const h = hash(k, r.i + 1), h2 = hash(k + 7, r.i + 3);
        const o = Core.ODDS[Math.min(Core.ODDS.length - 1, st.ws.lv - 1)], can = o.map((v, i) => v > 0 ? i : -1).filter(i => i >= 0);
        const slot = ALL_SLOTS[Math.floor(h * ALL_SLOTS.length)], rarity = can[Math.floor(h2 * can.length)];
        return slot === 'shell' ? { slot, rarity, pattern: Core.PATTERN_KEYS[Math.floor(h2 * 97) % 4] } : { slot, rarity, lv: Math.max(1, Math.round(h2 * 9)) };
    }
    function symAt(r, k) {
        if (k === r.to && r.item)
            return r.item.part;
        if (k === r.prevK && r.prev)
            return r.prev.part;
        return randPart(r, k);
    }
    let coinHeld = 0;
    function startSpin(items, auto) {
        if (spin.on)
            finishSpin();
        const fast = auto || !!QA;
        Object.assign(spin, { on: true, hold: false, t: 0, fast, flash: 0, best: 0, keep: false, rarSeen: 0, rarShown: 0 });
        let t = fast ? 0.16 : 0.34;
        const gap = fast ? 0.07 : 0.16;
        for (let i = 0; i < cab.n; i++) {
            const r = reels[i], it = items[i];
            r.stamp = 0;
            r.glow = 0;
            r.flash = 0;
            if (!it) {
                r.prev = r.item = null;
                r.done = true;
                r.idle = true;
                continue;
            }
            r.tease = !fast && it.part.rarity >= 2;
            if (r.tease)
                t += 0.6;
            Object.assign(r, { prev: r.item, prevK: r.to, item: it, done: false, stopT: null, stop: t, idle: false });
            t += gap;
            spin.best = Math.max(spin.best, it.part.rarity);
            if (it.n && !(QA && QA.draw === false)) {
                inflight.coin += it.n;
                coinHeld += it.n;
            }
        }
    }
    function finishSpin() { for (const r of reels)
        if (!r.done) {
            r.pos = r.to = Math.floor(r.pos) + 1;
            r.done = true;
            r.stopT = null;
            reelStopped(r.i, true);
        } spin.on = false; spin.hold = false; }
    function skipSpin() {
        if (!spin.on)
            return false;
        if (spin.hold) {
            spin.revealAt = 0;
            return true;
        }
        let j = 0;
        for (const r of reels)
            if (!r.done && r.stopT == null) {
                r.stop = Math.min(r.stop, spin.t + 0.05 * j++);
                r.tease = false;
            }
        return true;
    }
    const backOut = k => { const c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
    function stepSpin(dt) {
        for (const r of reels) {
            if (r.flash > 0)
                r.flash -= dt;
            if (r.stamp > 0)
                r.stamp -= dt;
            if (r.glow > 0)
                r.glow -= dt;
        }
        if (spin.flash > 0)
            spin.flash -= dt;
        if (!spin.on)
            return;
        spin.t += dt;
        if (spin.hold) {
            if (spin.t >= spin.revealAt) {
                spin.on = false;
                spin.hold = false;
            }
            return;
        }
        let left = 0;
        for (const r of reels) {
            if (r.done || r.i >= cab.n)
                continue;
            left++;
            if (r.stopT != null) {
                r.stopT += dt;
                const k = Math.min(1, r.stopT / 0.22);
                r.pos = r.from + (r.to - r.from) * backOut(k);
                if (k >= 1) {
                    r.pos = r.to;
                    r.done = true;
                    r.stopT = null;
                    reelStopped(r.i);
                }
                continue;
            }
            let v = 17;
            const teasing = r.tease && spin.t > r.stop - 0.6;
            if (teasing)
                v = 17 - 13.5 * Math.min(1, (spin.t - (r.stop - 0.6)) / 0.5);
            const k0 = Math.floor(r.pos);
            r.pos += v * dt;
            if (Math.floor(r.pos) !== k0 && !spin.fast) {
                if (teasing)
                    SND.play('tease', Math.floor(spin.t * 20));
                else
                    SND.play('rtick');
            }
            if (spin.t >= r.stop) {
                r.from = r.pos;
                r.to = Math.floor(r.pos) + (v < 7 ? 1 : 2);
                r.stopT = 0;
            }
        }
        if (!left)
            spin.on = false;
    }
    function winRect(i) { const [x, y, w, h] = GEO[cab.n].win[i]; return { x: cab.x + x, y: cab.y + y, w, h, cx: cab.x + x + w / 2, cy: cab.y + y + h / 2 }; }
    function reelStopped(i, quiet) {
        const r = reels[i], it = r.item;
        if (!it)
            return;
        const p = it.part, w = winRect(i);
        r.flash = 0.2;
        if (it.n && coinHeld > 0) {
            const n = Math.min(it.n, coinHeld);
            coinHeld -= n;
            inflight.coin -= n;
            addDrop('coin', n, w.cx, w.cy, false, 0.12);
        }
        if (it.fate === 'keep') {
            r.glow = 99;
            spin.keep = true;
        }
        else
            r.stamp = 2.2;
        if (!quiet) {
            SND.play(spin.fast ? 'rtick' : 'reel');
            if (it.n && !spin.fast)
                floatText('+' + fmt(it.n), w.cx - 12, cab.y - 4, '#ffd23f', 13, 'sm');
            if (p.rarity >= 2) {
                for (let k = 0; k < (spin.fast ? 6 : 10 + p.rarity * 3); k++) {
                    const a = Math.random() * Math.PI * 2, sp = 70 + Math.random() * 130;
                    fx.sparks.push({ x: w.cx, y: w.cy - 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 110, t: 0, life: 0.6 + Math.random() * 0.4, color: Math.random() < 0.5 ? rarColor(p.rarity) : '#fff3b0' });
                }
                if (!spin.fast) {
                    if (!(spin.rarSeen & (1 << p.rarity))) {
                        spin.rarSeen |= 1 << p.rarity;
                        floatText(Core.RARITY[p.rarity].name + '!', w.cx - 34, cab.y - 22 - 22 * spin.rarShown++, rarColor(p.rarity), p.rarity >= 3 ? 24 : 20, 'sm');
                    }
                    SND.play('jackpot', p.rarity);
                }
            }
            else if (it.fate === 'keep' && !spin.fast)
                SND.play('better');
            const worn = st.eq[p.slot];
            if (it.fate === 'sell' && !spin.fast && lvTold < 2 && p.lv && worn && worn.lv < p.lv && worn.rarity > p.rarity) {
                lvTold++;
                toast(`Lv.${p.lv} sold: your ${Core.RARITY[worn.rarity].name} Lv.${worn.lv} is stronger`, 2.8);
            }
        }
        if (reels.slice(0, cab.n).every(q => q.done)) {
            spin.hold = true;
            spin.revealAt = spin.t + (spin.fast ? 0.12 : spin.best >= 2 ? 0.6 : spin.keep ? 0.35 : 0.15);
            if (spin.best >= 2) {
                spin.flash = spin.fast ? 0.6 : 1.4;
                spin.flashColor = rarColor(spin.best);
                fx.mburst = { t: 0, color: rarColor(spin.best), big: spin.best >= 3, dur: spin.fast ? 0.5 : 0.9 };
            }
            else if (spin.keep) {
                spin.flash = 0.7;
                spin.flashColor = '#7dff6a';
                if (!spin.fast)
                    floatText('▲ Better!', cab.x + cab.w / 2 - 34, cab.y - 10, '#9cff6b', 19, 'sm');
            }
        }
    }
    function drawItem(x, y, w, h, p, cy, dim) {
        const tw = w - 4, th = h - 4, tx = x + 2, ty = cy - th / 2;
        const bg = IMG[tileOf(p.rarity)];
        if (bg && bg.naturalWidth)
            rctx.drawImage(bg, tx, ty, tw, th);
        const im = iconImg(p);
        if (im) {
            const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, s = Math.min((tw - 8) / iw, (th - 15) / ih);
            rctx.drawImage(im, x + w / 2 - iw * s / 2, ty + 3 + (th - 15 - ih * s) / 2, iw * s, ih * s);
        }
        const t = p.slot === 'shell' ? Core.PATTERNS[p.pattern].name : 'Lv.' + p.lv;
        const fs = Math.min(1.3, Math.max(1, w / 38));
        rctx.font = `800 ${(t.length > 5 ? 7.5 : 8.5) * fs}px ui-rounded, "Arial Rounded MT Bold", sans-serif`;
        rctx.textAlign = 'center';
        rctx.textBaseline = 'middle';
        rctx.lineWidth = 2.5;
        rctx.strokeStyle = '#14100c';
        rctx.strokeText(t, x + w / 2, ty + th - 6 * fs);
        rctx.fillStyle = '#fff';
        rctx.fillText(t, x + w / 2, ty + th - 6 * fs);
        if (dim) {
            rctx.fillStyle = 'rgba(0,0,0,.35)';
            rctx.fillRect(tx, ty, tw, th);
        }
    }
    function stamp(txt, x, y, w, h, color, a) {
        rctx.save();
        rctx.globalAlpha = a;
        rctx.translate(x + w / 2, y + h / 2 + 2);
        rctx.rotate(-0.2);
        rctx.font = '900 10px ui-rounded, "Arial Rounded MT Bold", sans-serif';
        rctx.textAlign = 'center';
        rctx.textBaseline = 'middle';
        const tw = rctx.measureText(txt).width + 8;
        rctx.fillStyle = 'rgba(255,248,235,.92)';
        rctx.fillRect(-tw / 2, -7, tw, 14);
        rctx.strokeStyle = color;
        rctx.lineWidth = 2;
        rctx.strokeRect(-tw / 2, -7, tw, 14);
        rctx.fillStyle = color;
        rctx.fillText(txt, 0, 0.5);
        rctx.restore();
    }
    function drawReels(dt) {
        stepSpin(dt);
        const G = GEO[cab.n];
        if (!G)
            return;
        rctx.clearRect(0, 0, G.w, G.h);
        for (let i = 0; i < cab.n; i++) {
            const r = reels[i], [x, y, w, h] = G.win[i];
            rctx.save();
            rctx.beginPath();
            rctx.rect(x, y, w, h);
            rctx.clip();
            rctx.fillStyle = '#f3ead8';
            rctx.fillRect(x, y, w, h);
            if (r.idle && !r.item) {
                const im = IMG.pouch;
                rctx.globalAlpha = 0.28;
                if (im)
                    rctx.drawImage(im, x + w / 2 - 12, y + h / 2 - 12, 24, 24);
                rctx.globalAlpha = 1;
            }
            else {
                const k0 = Math.floor(r.pos), moving = !r.done && r.stopT == null;
                for (let k = k0 - 1; k <= k0 + 1; k++) {
                    const cy = y + h / 2 + (r.pos - k) * h;
                    if (cy < y - h || cy > y + 2 * h)
                        continue;
                    const p = symAt(r, k);
                    if (!p)
                        continue;
                    if (moving) {
                        rctx.globalAlpha = 0.35;
                        drawItem(x, y, w, h, p, cy - 8);
                        rctx.globalAlpha = 0.75;
                    }
                    drawItem(x, y, w, h, p, cy, r.done && r.item && r.item.fate !== 'keep' && r.stamp <= 0);
                    rctx.globalAlpha = 1;
                }
            }
            const g = rctx.createLinearGradient(0, y, 0, y + h);
            g.addColorStop(0, 'rgba(20,12,4,.6)');
            g.addColorStop(0.22, 'rgba(20,12,4,0)');
            g.addColorStop(0.78, 'rgba(20,12,4,0)');
            g.addColorStop(1, 'rgba(20,12,4,.6)');
            rctx.fillStyle = g;
            rctx.fillRect(x, y, w, h);
            rctx.fillStyle = 'rgba(255,255,255,.18)';
            rctx.fillRect(x + 3, y + 3, w - 6, 2);
            if (r.flash > 0) {
                rctx.fillStyle = `rgba(255,255,255,${(r.flash / 0.2) * 0.6})`;
                rctx.fillRect(x, y, w, h);
            }
            rctx.restore();
            if (r.done && r.item) {
                const it = r.item;
                if (it.fate === 'keep' && r.glow > 0 && (st.pending || spin.on)) {
                    rctx.strokeStyle = '#7dff6a';
                    rctx.globalAlpha = 0.6 + 0.4 * Math.sin(vt * 10);
                    rctx.lineWidth = 3;
                    rctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
                    rctx.globalAlpha = 1;
                    rctx.font = '900 13px ui-rounded, sans-serif';
                    rctx.textAlign = 'right';
                    rctx.textBaseline = 'top';
                    rctx.lineWidth = 3;
                    rctx.strokeStyle = '#14100c';
                    rctx.strokeText('▲', x + w - 1, y + 1);
                    rctx.fillStyle = '#5cff4a';
                    rctx.fillText('▲', x + w - 1, y + 1);
                }
                else if (r.stamp > 0)
                    stamp(it.fate === 'rack' ? 'SAVED' : 'SOLD', x, y, w, h, it.fate === 'rack' ? '#2a6fc0' : '#d0392b', Math.min(1, r.stamp / 0.4));
            }
            if (spin.flash > 0 && r.done && r.item && r.item.part.rarity >= 2 && spin.flashColor !== '#7dff6a') {
                rctx.strokeStyle = rarColor(r.item.part.rarity);
                rctx.globalAlpha = 0.5 + 0.5 * Math.sin(vt * 22);
                rctx.lineWidth = 3;
                rctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
                rctx.globalAlpha = 1;
            }
        }
        const base = themeOf(st.stage.world).bulb, nb = G.bulbs.length;
        G.bulbs.forEach((bx, j) => {
            let on = 0.55 + 0.25 * Math.sin(vt * 2 + j), col = base;
            if (spin.flash > 0) {
                on = Math.sin(vt * 26) > 0 ? 1 : 0.15;
                col = hexRgb(spin.flashColor);
            }
            else if (spin.on && !spin.hold) {
                const c = Math.floor(vt * 16) % nb;
                on = (c === j || (c + Math.floor(nb / 2)) % nb === j) ? 1 : 0.15;
            }
            if (on < 0.3) {
                rctx.fillStyle = 'rgba(25,12,0,.55)';
                rctx.beginPath();
                rctx.arc(bx, G.bulbY, 3, 0, Math.PI * 2);
                rctx.fill();
            }
            const gr = rctx.createRadialGradient(bx, G.bulbY, 0, bx, G.bulbY, 8);
            gr.addColorStop(0, `rgba(${col},${0.9 * on})`);
            gr.addColorStop(1, `rgba(${col},0)`);
            rctx.fillStyle = gr;
            rctx.fillRect(bx - 8, G.bulbY - 8, 16, 16);
        });
        if (spin.on || spin.flash > 0) {
            const [fx0, fy0] = G.fuse, f = 0.6 + 0.4 * Math.random(), gr = rctx.createRadialGradient(fx0, fy0, 0, fx0, fy0, 9 * f);
            gr.addColorStop(0, 'rgba(255,245,180,.95)');
            gr.addColorStop(1, 'rgba(255,140,20,0)');
            rctx.fillStyle = gr;
            rctx.fillRect(fx0 - 10, fy0 - 10, 20, 20);
        }
    }
    function hexRgb(h) { const n = parseInt(h.slice(1), 16); return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`; }
    const cardHeld = p => !!p && spin.on && st.from === 'pack';
    const BL = { fins: [1.30, 0, 0.26], ring: [1.22, 0, 0.36], band: [1.00, 0, 0.22], core: [0.27, 0, 0.25], mark: [0.42, 0, -0.06],
        charm: [0.20, 0, 0.60], cap: [0.46, 0, -0.46], fuse: [0.30, 0.06, -0.72], plug: [0.15, 0.40, -0.40] };
    const BR = 80, BCW = 1.6, BCH = 1.85, BCY = 1.0;
    const bombCache = {};
    const partTier = (eq, s) => eq[s] ? tierOf(eq[s].rarity) : 0;
    function bombArt(eq, hot) {
        const sh = eq.shell || { rarity: 0, pattern: 'cross' };
        const key = [hot ? 'body_hot' : bodyOf(sh.rarity), markOf(sh), ...Core.PART_SLOTS.map(s => partTier(eq, s))].join(':');
        if (bombCache[key])
            return bombCache[key];
        const c = document.createElement('canvas');
        c.width = BR * BCW;
        c.height = BR * BCH;
        const x = c.getContext('2d'), cx = BR * BCW / 2, cy = BR * BCY;
        let ok = true;
        const P = (k, name, half, rot) => {
            const im = IMG[name];
            if (!im || !im.naturalWidth) {
                ok = false;
                return;
            }
            const [w, ax, ay] = BL[k], dw = w * BR, dh = dw * im.naturalHeight / im.naturalWidth, nh = im.naturalHeight / 2;
            x.save();
            x.translate(cx + ax * BR, cy + ay * BR);
            if (rot)
                x.rotate(rot);
            if (half === 'top')
                x.drawImage(im, 0, 0, im.naturalWidth, nh, -dw / 2, -dh / 2, dw, dh / 2);
            else if (half === 'bot')
                x.drawImage(im, 0, nh, im.naturalWidth, nh, -dw / 2, 0, dw, dh / 2);
            else
                x.drawImage(im, -dw / 2, -dh / 2, dw, dh);
            x.restore();
        };
        const t = s => partTier(eq, s);
        if (t('fins'))
            P('fins', 'b_fins_' + t('fins'));
        if (t('ring'))
            P('ring', 'b_ring_' + t('ring'), 'top');
        const body = IMG[hot ? 'body_hot' : bodyOf(sh.rarity)];
        if (body && body.naturalWidth)
            x.drawImage(body, cx - BR / 2, cy - BR * body.naturalHeight / body.naturalWidth / 2, BR, BR * body.naturalHeight / body.naturalWidth);
        else
            ok = false;
        P('mark', markOf(sh));
        if (t('band'))
            P('band', 'b_band_' + t('band'));
        if (t('core'))
            P('core', 'b_core_' + t('core'));
        if (t('charm'))
            P('charm', 'b_charm_' + t('charm'));
        if (t('ring'))
            P('ring', 'b_ring_' + t('ring'), 'bot');
        if (t('cap'))
            P('cap', 'b_cap_' + t('cap'));
        P('fuse', 'b_fuse_' + (t('fuse') || 1));
        if (t('spark'))
            P('plug', 'b_plug_' + t('spark'), null, 35 * Math.PI / 180);
        if (ok)
            bombCache[key] = c;
        return c;
    }
    const tintC = new Map();
    function tintOf(c, color) {
        let m = tintC.get(c);
        if (!m)
            tintC.set(c, (m = {}));
        if (m[color])
            return m[color];
        const t = document.createElement('canvas');
        t.width = c.width;
        t.height = c.height;
        const x = t.getContext('2d');
        x.drawImage(c, 0, 0);
        x.globalCompositeOperation = 'source-atop';
        x.fillStyle = color;
        x.fillRect(0, 0, t.width, t.height);
        return (m[color] = t);
    }
    const bombParts = eq => Core.PART_SLOTS.filter(s => eq[s]).length;
    function drawImg(name, x, y, w, h) { const im = IMG[name]; if (im && im.complete && im.naturalWidth)
        ctx.drawImage(im, x, y, w, h); }
    function drawTint(name, color, alpha, x, y, w, h) { const c = tinted(name, color); if (!c)
        return; ctx.save(); ctx.globalAlpha = alpha; ctx.drawImage(c, x, y, w, h); ctx.restore(); }
    function label(txt, x, y, size, fill, stroke) {
        ctx.font = `800 ${size}px ui-rounded, "Arial Rounded MT Bold", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3;
        ctx.strokeStyle = stroke || '#2a1206';
        ctx.strokeText(txt, x, y);
        ctx.fillStyle = fill || '#fff';
        ctx.fillText(txt, x, y);
    }
    function bombPos() { const b = st.bomb; return { x: b.x * CELL, y: b.y * CELL }; }
    function drawArena(dt, fdt) {
        const g = st.stage, b = st.bomb;
        let previewTag = false;
        ctx.save();
        ctx.clearRect(0, 0, 360, 360);
        if (fx.shake > 0 && !fx.still) {
            fx.shake -= dt;
            ctx.translate((Math.random() - 0.5) * fx.shakeK * 2, (Math.random() - 0.5) * fx.shakeK * 2);
        }
        const TH = themeOf(g.world), still = !!fx.still;
        if (!still)
            fx.drawn = true;
        let slideX = 0;
        if (fx.oldBoard && g.phase === 'intro') {
            const k = Math.min(1, (Core.C.introT - g.phaseT) / 0.45), e = 1 - Math.pow(1 - k, 3);
            slideX = 360 * (1 - e);
            if (k >= 1)
                fx.oldBoard = null;
        }
        else if (fx.oldBoard && g.phase !== 'intro')
            fx.oldBoard = null;
        if (slideX)
            ctx.translate(slideX, 0);
        if (TH.floor) {
            for (let y = 0; y < N; y++)
                for (let x = 0; x < N; x++) {
                    drawImg(TH.floor[0], x * CELL, y * CELL, CELL, CELL);
                    if (hash(x * 13 + y, 5) < 0.3) {
                        ctx.globalAlpha = 0.5;
                        drawImg(TH.floor[1], x * CELL, y * CELL, CELL, CELL);
                        ctx.globalAlpha = 1;
                    }
                }
            ctx.fillStyle = TH === THEME.lava ? 'rgba(22,12,14,0.55)' : 'rgba(235,245,255,0.25)';
            ctx.fillRect(0, 0, 360, 360);
        }
        else
            for (let y = 0; y < N; y++)
                for (let x = 0; x < N; x++)
                    if ((x + y) % 2) {
                        ctx.fillStyle = 'rgba(150,110,60,0.06)';
                        ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
                    }
        for (let y = 0; y < N; y++)
            for (let x = 0; x < N; x++)
                if (g.grid[y][x] === 2) {
                    drawImg('lava_pool', x * CELL, y * CELL, CELL, CELL);
                    const gl = 0.12 + 0.1 * Math.sin(vt * 3 + x * 0.9 + y);
                    ctx.fillStyle = `rgba(255,190,60,${gl})`;
                    ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
                }
        ctx.strokeStyle = TH === THEME.sand ? 'rgba(140,100,55,0.22)' : TH === THEME.ice ? 'rgba(70,120,170,0.22)' : 'rgba(0,0,0,0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 1; i < N; i++) {
            ctx.moveTo(i * CELL + 0.5, 0);
            ctx.lineTo(i * CELL + 0.5, 360);
            ctx.moveTo(0, i * CELL + 0.5);
            ctx.lineTo(360, i * CELL + 0.5);
        }
        ctx.stroke();
        if (!g.grid[b.cy][b.cx])
            fx.lastOpen = [b.cx, b.cy];
        if (st.pending && !cardHeld(st.pending) && st.pending.slot === 'shell') {
            const [ox, oy] = g.grid[b.cy][b.cx] && fx.lastOpen ? fx.lastOpen : [b.cx, b.cy];
            const p = st.pending, cells = Core.cellsFor(g.grid, g.crates, p.pattern, Core.flame(p.pattern, p.rarity), ox, oy);
            const pc = TH === THEME.lava ? '70,225,255' : '255,170,20';
            ctx.fillStyle = `rgba(${pc},${0.5 + 0.15 * Math.sin(vt * 6)})`;
            ctx.strokeStyle = TH === THEME.lava ? 'rgba(0,120,190,0.95)' : 'rgba(214,96,0,0.9)';
            ctx.lineWidth = 2;
            for (const [x, y] of cells) {
                ctx.fillRect(x * CELL + 2, y * CELL + 2, CELL - 4, CELL - 4);
                ctx.strokeRect(x * CELL + 3, y * CELL + 3, CELL - 6, CELL - 6);
            }
            previewTag = true;
        }
        const due = st.bomb.hp > 0 ? Math.max(0, 1 - st.bomb.fuse / 0.35) : 0;
        for (const m of g.marks) {
            const s = (m.boss ? 34 : 26) * (1 + 0.35 * due), a = Math.min(1, 0.55 + 0.3 * Math.sin(vt * 5 + m.x) + due);
            ctx.globalAlpha = a;
            drawImg('skull', (m.x + 0.5) * CELL - s / 2, (m.y + 0.5) * CELL - s / 2, s, s);
        }
        ctx.globalAlpha = 1;
        const pegWorld = !!Core.WORLDS[g.world].pegs;
        for (const [k, w] of fx.wig)
            if ((w.t += fdt) > 0.3)
                fx.wig.delete(k);
        const items = [];
        for (let y = 0; y < N; y++)
            for (let x = 0; x < N; x++) {
                const stone = g.grid[y][x] === 1, crate = !g.grid[y][x] && g.crates.has(x + ',' + y);
                if (!stone && !crate)
                    continue;
                items.push([(y + 0.5) * CELL, () => {
                        const w = fx.wig.get(x + ',' + y), q = w ? 1 - w.t / 0.3 : 0, wx = w ? Math.sin(w.t * 60) * 2.2 * q * w.dx : 0, wy = w ? Math.sin(w.t * 60) * 2.2 * q * w.dy : 0;
                        let nm, bx, by, bw, bh;
                        if (stone && pegWorld) {
                            nm = TH === THEME.ice ? 'peg_ice' : 'peg';
                            bw = 30;
                            bh = nm === 'peg' ? 32 : 34;
                            bx = x * CELL + 5;
                            by = y * CELL + (nm === 'peg' ? 2 : 0);
                            ctx.fillStyle = 'rgba(20,40,70,0.2)';
                            ctx.beginPath();
                            ctx.ellipse(x * CELL + 20, y * CELL + 32, 14, 4, 0, 0, Math.PI * 2);
                            ctx.fill();
                        }
                        else if (stone) {
                            nm = TH.stone;
                            bx = x * CELL + 2;
                            by = y * CELL - 1;
                            bw = 36;
                            bh = 40;
                            if (nm === 'obsidian') {
                                bx = x * CELL + 3;
                                bw = 34;
                            }
                        }
                        else {
                            nm = TH.crate;
                            bx = x * CELL + 2;
                            by = y * CELL + 1;
                            bw = 36;
                            bh = nm === 'crate' ? 38 : 37.5;
                        }
                        drawImg(nm, bx + wx, by + wy, bw, bh);
                        if (w && w.t < 0.12)
                            drawTint(nm, '#ffffff', (1 - w.t / 0.12) * 0.55, bx + wx, by + wy, bw, bh);
                    }]);
            }
        for (const e of g.enemies) {
            if (!fx.seen.has(e.id))
                fx.seen.set(e.id, vt);
            items.push([(e.y + 0.5) * CELL + 0.2, () => {
                    const age = vt - fx.seen.get(e.id), sc = Math.min(1, age / 0.25) * (e.boss ? 1.3 : 1);
                    const moving = Math.hypot(e.cx - e.x, e.cy - e.y) > 0.02;
                    const hop = moving ? Math.abs(Math.sin(vt * 18)) * 4 : Math.sin(vt * 5 + e.id) * 1.2;
                    const px = (e.x + 0.5) * CELL, py = (e.y + 0.5) * CELL - hop;
                    const bk = e.bonk > 0 ? e.bonk / 0.25 : 0;
                    const name = e.boss ? TH.boss : TH.slime, im = IMG[name], rr = im && im.naturalWidth ? im.naturalHeight / im.naturalWidth : 1.05;
                    const w = 32 * sc * (1 + 0.25 * bk), h = 32 * rr * sc * (1 - 0.2 * bk);
                    ctx.fillStyle = 'rgba(60,30,10,0.18)';
                    ctx.beginPath();
                    ctx.ellipse(px, (e.y + 0.5) * CELL + 14, 12 * sc, 4 * sc, 0, 0, Math.PI * 2);
                    ctx.fill();
                    drawImg(name, px - w / 2, py - h / 2 - 2, w, h);
                    if (e.hit > 0)
                        drawTint(name, '#ffffff', e.hit / 0.2 * 0.8, px - w / 2, py - h / 2 - 2, w, h);
                    else if (bk > 0)
                        drawTint(name, '#ffffff', bk * 0.45, px - w / 2, py - h / 2 - 2, w, h);
                    if (sc >= 1 || (e.boss && sc >= 1.3))
                        label(fmt(e.hp), px, py + (e.boss ? 8 : 6), e.boss ? 12 : 11, '#fff', '#3a0d0a');
                }]);
        }
        fx.lunges = fx.lunges.filter(l => (l.t += dt) < 0.22);
        const bp = bombPos();
        if (fx.bpx != null && dt > 0) {
            const d = Math.hypot(b.x - fx.bpx, b.y - fx.bpy);
            if (d < 0.5)
                fx.roll += d;
        }
        fx.bpx = b.x;
        fx.bpy = b.y;
        if (fx.squash > 0)
            fx.squash -= fdt;
        if ($('danger').classList.contains('on') && g.phase === 'play' && dt > 0) {
            if ((fx.beatT = (fx.beatT || 0) - fdt) <= 0) {
                fx.beatT = 0.9;
                SND.play('beat');
            }
        }
        else
            fx.beatT = 0;
        const pun = fx.lvPunch > 0 ? (fx.lvPunch -= dt, Math.sin(fx.lvPunch / 0.45 * Math.PI) * 0.25) : 0;
        let bombTag = null;
        items.push([bp.y + 0.1, () => {
                for (const l of fx.lunges) {
                    const k = l.t / 0.22, e = k * k, px = (l.x + 0.5) * CELL * (1 - e) + bp.x * e, py = (l.y + 0.5) * CELL * (1 - e) + bp.y * e;
                    const s = (l.boss ? 40 : 32) * (1 + 0.2 * k);
                    drawImg(l.boss ? TH.boss : TH.slime, px - s / 2, py - s / 2, s, s);
                }
                const broken = g.phase === 'fail';
                const hotK = broken ? 0 : Math.max(0, Math.min(1, (0.3 - b.fuse) / 0.3));
                const bx = bp.x, by = bp.y;
                const rock = broken ? 0 : Math.sin(fx.roll * Math.PI * 2.2), lift = broken ? 0 : Math.abs(rock) * 1.2;
                let drop = 0;
                if (g.phase === 'intro' && !still) {
                    const k = Math.max(0, Math.min(1, (Core.C.introT - g.phaseT - 0.3) / 0.55));
                    drop = -300 * (1 - bounceOut(k));
                    if (k > 0.35 && !fx.dropThud) {
                        fx.dropThud = true;
                        if (!QA) {
                            fx.squash = 0.16;
                            fx.sqAx = 'y';
                            fx.puffs.push({ x: bx - 10, y: by + 12, nx: -1, ny: 0, t: 0 }, { x: bx + 10, y: by + 12, nx: 1, ny: 0, t: 0 });
                            SND.play('tok');
                        }
                    }
                }
                if (drop > -40) {
                    ctx.fillStyle = 'rgba(40,20,5,0.25)';
                    ctx.beginPath();
                    ctx.ellipse(bx, by + 12, 13, 4, 0, 0, Math.PI * 2);
                    ctx.fill();
                }
                const sq = fx.squash > 0 ? fx.squash / 0.16 : 0;
                const side = fx.sqAx === 'x';
                const sx = 1 + (side ? -0.24 : 0.22) * sq, sy = 1 + (side ? 0.14 : -0.2) * sq;
                if (broken) {
                    const bw = 36, bh = bw * 412 / 307, foot = by + bh * 0.28;
                    ctx.save();
                    ctx.translate(bx, foot);
                    drawImg('bomb_broken', -bw / 2, -bh, bw, bh);
                    ctx.restore();
                }
                else {
                    const shR = st.eq.shell ? st.eq.shell.rarity : 0;
                    const B = 33 * (1 + 0.03 * bombParts(st.eq) + 0.02 * shR + 0.03 * st.stage.world) * (1 + pun) * (1 + 0.1 * hotK + Math.sin(vt * 40) * 0.03 * hotK);
                    const foot = by - lift + drop + B * 0.47;
                    const art = bombArt(st.eq, false), w = B * BCW, h = B * BCH, ox = -w / 2, oy = -0.47 * B - BCY * B;
                    if (shR >= 2 && drop > -40) {
                        const gx = bx, gy = by - lift + drop, rr = B * (0.95 + 0.05 * Math.sin(vt * 3)) * (1 + 0.25 * hotK), rgb = hexRgb(rarColor(shR));
                        const gr = ctx.createRadialGradient(gx, gy, B * 0.3, gx, gy, rr);
                        gr.addColorStop(0, `rgba(${rgb},${0.22 + 0.05 * shR + 0.3 * hotK})`);
                        gr.addColorStop(1, `rgba(${rgb},0)`);
                        ctx.fillStyle = gr;
                        ctx.fillRect(gx - rr, gy - rr, rr * 2, rr * 2);
                    }
                    ctx.save();
                    ctx.translate(bx, foot);
                    ctx.rotate(rock * 0.14);
                    ctx.scale(sx, sy);
                    ctx.drawImage(art, ox, oy, w, h);
                    if (hotK > 0) {
                        ctx.globalAlpha = hotK * 0.85;
                        ctx.drawImage(bombArt(st.eq, true), ox, oy, w, h);
                        ctx.globalAlpha = 1;
                    }
                    if (b.hit > 0) {
                        ctx.globalAlpha = Math.min(1, b.hit / 0.3) * 0.7;
                        ctx.drawImage(tintOf(art, '#ff3020'), ox, oy, w, h);
                        ctx.globalAlpha = 1;
                    }
                    if (fx.bombFlash > 0) {
                        ctx.globalAlpha = Math.min(1, fx.bombFlash / 0.5) * 0.9;
                        ctx.drawImage(tintOf(art, '#ffffff'), ox, oy, w, h);
                        ctx.globalAlpha = 1;
                    }
                    ctx.restore();
                }
                if (fx.bombFlash > 0)
                    fx.bombFlash -= fdt;
                bombTag = () => {
                    if (drop < -4)
                        return;
                    if (!broken) {
                        const bd = Core.blast(st);
                        label(fmt(bd), bx, by + 11, bd >= 1000 ? 9 : 10, '#ffe27a', '#000');
                    }
                    const mh = Core.maxHp(st), k = Math.max(0, b.hp) / mh;
                    ctx.fillStyle = 'rgba(20,12,6,0.8)';
                    ctx.fillRect(bx - 15, by + 17, 30, 5);
                    ctx.fillStyle = k < 0.35 ? '#e5452f' : '#58c94a';
                    ctx.fillRect(bx - 14, by + 18, 28 * k, 3);
                };
            }]);
        items.sort((a, b2) => a[0] - b2[0]);
        for (const it of items)
            it[1]();
        fx.fires = fx.fires.filter(f => (f.t += fdt) < 0.45);
        for (const f of fx.fires) {
            const q = f.t / 0.45, s = CELL * (0.7 + 0.4 * Math.min(1, q * 3));
            ctx.globalAlpha = 1 - q * q;
            drawImg(f.c || 'fire', (f.x + 0.5) * CELL - s / 2, (f.y + 0.5) * CELL - s / 2, s, s);
        }
        fx.bursts = fx.bursts.filter(f => (f.t += fdt) < 0.35);
        for (const f of fx.bursts) {
            const q = f.t / 0.35, s = CELL * f.s * (0.8 + 0.8 * q);
            ctx.globalAlpha = 1 - q;
            if (f.red)
                drawTint('burst', '#ff2a1a', 1 - q, f.x - s / 2, f.y - s / 2, s, s);
            else
                drawImg(f.c || 'burst', f.x - s / 2, f.y - s / 2, s, s);
        }
        fx.rings = fx.rings.filter(r => (r.t += fdt) < 0.28);
        for (const r of fx.rings) {
            if (r.t < 0)
                continue;
            const q = r.t / 0.28;
            ctx.globalAlpha = (1 - q) * 0.8;
            ctx.strokeStyle = r.c || '#fff6d0';
            ctx.lineWidth = 5 * (1 - q) + 1;
            ctx.beginPath();
            ctx.arc(r.x, r.y, 10 + q * r.r, 0, Math.PI * 2);
            ctx.stroke();
        }
        ctx.globalAlpha = 1;
        if (bombTag)
            bombTag();
        fx.puffs = fx.puffs.filter(f => (f.t += fdt) < 0.4);
        for (const f of fx.puffs) {
            const q = f.t / 0.4;
            if (f.spark && q < 0.45) {
                ctx.save();
                ctx.globalAlpha = 1 - q / 0.45;
                ctx.translate(f.x, f.y);
                ctx.rotate(Math.atan2(f.ny, f.nx) + Math.PI);
                drawImg('hitspark', -15, -10, 14, 20);
                ctx.restore();
            }
            ctx.globalAlpha = (1 - q) * 0.9;
            const s = 10 + q * 10;
            drawImg(TH.dust, f.x + f.nx * q * 8 - s / 2, f.y + f.ny * q * 8 - s * 0.4 - q * 4, s, s * 0.8);
        }
        ctx.globalAlpha = 1;
        fx.debris = fx.debris.filter(f => (f.t += fdt) < 0.5);
        for (const f of fx.debris) {
            const q = f.t / 0.5;
            ctx.globalAlpha = 1 - q;
            drawImg('debris', (f.x + 0.5) * CELL - 20 - q * 4, (f.y + 0.5) * CELL - 20 - q * 10, 40 + q * 8, 40 + q * 8);
        }
        ctx.globalAlpha = 1;
        const numLife = n => n.crit ? 1.1 : n.red ? 0.9 : 0.7;
        fx.nums = fx.nums.filter(n => (n.t += fdt) < numLife(n));
        for (const n of fx.nums) {
            ctx.globalAlpha = 1 - n.t / numLife(n);
            if (n.crit) {
                const pop = n.t < 0.12 ? 1.5 - n.t / 0.12 * 0.5 : 1, y = n.y - 6 - n.t * 26;
                label('CRIT!', n.x, y - 24 * pop, 17 * pop, '#ff6a2a', '#2a1206');
                label('-' + fmt(n.n), n.x, y, 24 * pop, '#ffe14a', '#2a1206');
            }
            else
                label('-' + fmt(n.n), n.x, n.y - n.t * 30, n.red ? 17 : 13, n.red ? '#ff4b3a' : '#ffd23f', '#2a1206');
        }
        ctx.globalAlpha = 1;
        if (previewTag) {
            const ty = bombPos().y < 2 * CELL ? 290 : 6;
            ctx.fillStyle = 'rgba(42,18,6,0.82)';
            ctx.beginPath();
            ctx.roundRect(96, ty, 168, 24, 12);
            ctx.fill();
            ctx.fillStyle = TH === THEME.lava ? 'rgba(70,225,255,0.95)' : 'rgba(255,170,20,0.9)';
            ctx.fillRect(108, ty + 6, 12, 12);
            ctx.font = '800 12px ui-rounded, "Arial Rounded MT Bold", sans-serif';
            ctx.textAlign = 'left';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#fff';
            ctx.fillText("= new shell's blast", 126, ty + 12.5);
        }
        if (slideX && fx.oldBoard) {
            ctx.translate(-slideX, 0);
            ctx.drawImage(fx.oldBoard, slideX - 360, 0, 360, 360);
        }
        ctx.restore();
    }
    function bounceOut(k) { const n = 7.5625, d = 2.75; if (k < 1 / d)
        return n * k * k; if (k < 2 / d)
        return n * (k -= 1.5 / d) * k + 0.75; if (k < 2.5 / d)
        return n * (k -= 2.25 / d) * k + 0.9375; return n * (k -= 2.625 / d) * k + 0.984375; }
    function snapBoard() {
        const c = document.createElement('canvas');
        c.width = $('arena').width;
        c.height = $('arena').height;
        c.getContext('2d').drawImage($('arena'), 0, 0);
        return c;
    }
    function drawPreview(w) {
        const cv = $('wPrevC'), pc = cv.getContext('2d'), keep = ctx, g = st.stage;
        if (g.world !== w)
            return;
        pc.setTransform(cv.width / 360, 0, 0, cv.height / 360, 0, 0);
        pc.clearRect(0, 0, 360, 360);
        const TH = themeOf(w);
        if (!TH.floor) {
            pc.fillStyle = '#f2e3c4';
            pc.fillRect(0, 0, 360, 360);
        }
        ctx = pc;
        fx.still = true;
        const ob = fx.oldBoard;
        fx.oldBoard = null;
        try {
            drawArena(0, 0);
        }
        finally {
            ctx = keep;
            fx.still = false;
            fx.oldBoard = ob;
        }
    }
    function targetOf(kind) { const r = rectIn(kind === 'powder' ? $('powderPill') : $('coinPill')); return { x: r.x + 18, y: r.y + 16 }; }
    function addDrop(kind, n, sx, sy, pop, delay) {
        if (QA && QA.draw === false)
            return;
        inflight[kind] += n;
        fx.drops.push({ kind, n, sx, sy, pop, t: -(delay || 0) });
    }
    function boardDrop(kind, n, x, y, ox, delay) { addDrop(kind, n, ARENA.x + (x + 0.5) * CELL + (ox || 0), ARENA.y + (y + 0.5) * CELL, true, delay); }
    function drawFx(dt) {
        fctx.clearRect(0, 0, 390, 844);
        fx.drops = fx.drops.filter(d => {
            d.t += dt;
            if (d.t < 0)
                return true;
            const im = IMG[d.kind === 'powder' ? 'pouch' : 'coin'];
            const popT = d.pop ? 0.35 : 0;
            if (d.t <= popT) {
                const k = d.t / 0.35;
                if (im)
                    fctx.drawImage(im, d.sx - 11, d.sy - 11 - Math.sin(k * Math.PI) * 14, 22, 22);
                return true;
            }
            const k = Math.min(1, (d.t - popT) / 0.55), e = k * k * (3 - 2 * k);
            const tg = targetOf(d.kind), cx = (d.sx + tg.x) / 2 + 40, cy = Math.min(d.sy, tg.y) - 60;
            const x = (1 - e) * (1 - e) * d.sx + 2 * (1 - e) * e * cx + e * e * tg.x, y = (1 - e) * (1 - e) * d.sy + 2 * (1 - e) * e * cy + e * e * tg.y;
            const s = 22 - 6 * e;
            if (im)
                fctx.drawImage(im, x - s / 2, y - s / 2, s, s);
            if (k >= 1) {
                inflight[d.kind] -= d.n;
                anim($(d.kind === 'powder' ? 'powderPill' : 'coinPill'), 'bump');
                SND.play('coin');
                return false;
            }
            return true;
        });
        if (fx.mburst) {
            const m = fx.mburst;
            m.t += dt;
            const q = m.t / m.dur;
            if (q >= 1)
                fx.mburst = null;
            else {
                const cx = cab.x + cab.w / 2, cy = cab.y + cab.h / 2;
                fctx.save();
                fctx.beginPath();
                fctx.rect(0, 0, 390, 844);
                fctx.rect(cab.x + 4, cab.y + 4, cab.w - 8, cab.h - 8);
                fctx.clip('evenodd');
                fctx.globalCompositeOperation = 'lighter';
                fctx.globalAlpha = (1 - q) * 0.55;
                fctx.save();
                fctx.translate(cx, cy);
                fctx.rotate(m.t * 1.6);
                fctx.fillStyle = m.color;
                const kk = Math.max(1, cab.w / 200), n = m.big ? 12 : 8, R = (90 + 90 * Math.min(1, q * 2)) * kk;
                for (let i = 0; i < n; i++) {
                    fctx.rotate(Math.PI * 2 / n);
                    fctx.beginPath();
                    fctx.moveTo(0, 0);
                    fctx.lineTo(R, -12);
                    fctx.lineTo(R, 12);
                    fctx.closePath();
                    fctx.fill();
                }
                fctx.restore();
                fctx.globalCompositeOperation = 'source-over';
                fctx.globalAlpha = (1 - q);
                fctx.strokeStyle = m.color;
                fctx.lineWidth = 6 * (1 - q) + 1;
                fctx.beginPath();
                fctx.arc(cx, cy, (60 + q * 110) * Math.max(1, cab.w / 200), 0, Math.PI * 2);
                fctx.stroke();
                fctx.restore();
            }
        }
        fx.sparks = fx.sparks.filter(p => {
            p.t += dt;
            if (p.t > p.life)
                return false;
            p.vy += 420 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            fctx.globalAlpha = 1 - p.t / p.life;
            fctx.fillStyle = p.color;
            const s = 4 * (1 - p.t / p.life) + 1.5;
            fctx.fillRect(p.x - s / 2, p.y - s / 2, s, s);
            fctx.globalAlpha = 1;
            return true;
        });
        fx.flyers = fx.flyers.filter(f => {
            f.t += dt;
            const k = Math.min(1, f.t / 0.32), e = 1 - (1 - k) * (1 - k);
            const x = f.sx + (f.tx - f.sx) * e, y = f.sy + (f.ty - f.sy) * e - Math.sin(k * Math.PI) * 40, s = f.s0 + (f.s1 - f.s0) * e;
            const im = f.im || IMG[f.img];
            if (im) {
                const r = (im.naturalHeight || im.height) / (im.naturalWidth || im.width) || 1;
                fctx.drawImage(im, x - s / 2, y - s * r / 2, s, s * r);
            }
            if (k >= 1) {
                if (f.done)
                    f.done();
                return false;
            }
            return true;
        });
    }
    function handleEvents() {
        for (const e of st.ev) {
            switch (e.type) {
                case 'boom': {
                    const r = st.eq.shell ? st.eq.shell.rarity : 0, fc = FIRE[r], bc = BURST[r], rc = r >= 2 ? rarColor(r) : null;
                    for (const [x, y] of e.cells)
                        fx.fires.push({ x, y, t: 0, c: fc });
                    fx.bursts.push({ x: (e.x + 0.5) * CELL, y: (e.y + 0.5) * CELL, s: 1.6 + 0.15 * Math.max(0, r - 1), t: 0, c: bc });
                    fx.shake = Math.max(fx.shake, r >= 3 ? 0.2 : 0.13);
                    fx.shakeK = Math.max(fx.shakeK, r >= 3 ? 5 : 3);
                    fx.rings.push({ x: (e.x + 0.5) * CELL, y: (e.y + 0.5) * CELL, r: 46 + 6 * e.cells.length, t: 0, c: rc });
                    if (r >= 3)
                        fx.rings.push({ x: (e.x + 0.5) * CELL, y: (e.y + 0.5) * CELL, r: 90 + 6 * e.cells.length, t: -0.06, c: '#ffffff' });
                    if (e.crit) {
                        fx.rings.push({ x: (e.x + 0.5) * CELL, y: (e.y + 0.5) * CELL, r: 120 + 6 * e.cells.length, t: -0.03, c: '#fff3a0' });
                        fx.shake = Math.max(fx.shake, 0.26);
                        fx.shakeK = Math.max(fx.shakeK, 7);
                        if (!QA)
                            fx.hitstop = Math.max(fx.hitstop, 0.06);
                    }
                    kills = 0;
                    boomAt = [e.x, e.y];
                    SND.play('boom');
                    if (e.crit)
                        SND.play('kill');
                    break;
                }
                case 'crate':
                    fx.debris.push({ x: e.x, y: e.y, t: 0 });
                    break;
                case 'dmg':
                    fx.nums.push({ x: (e.x + 0.5) * CELL, y: (e.y + 0.5) * CELL - 14, n: e.n, t: 0, crit: e.crit });
                    SND.play('hit');
                    break;
                case 'kill':
                    kills++;
                    fx.bursts.push({ x: (e.x + 0.5) * CELL, y: (e.y + 0.5) * CELL, s: e.boss ? 1.6 : 0.8, t: 0, c: BURST[st.eq.shell ? st.eq.shell.rarity : 0] });
                    SND.play('kill');
                    if (!QA)
                        fx.hitstop = Math.max(fx.hitstop, e.boss ? 0.12 : 0.045);
                    break;
                case 'poof':
                    fx.bursts.push({ x: (e.x + 0.5) * CELL, y: (e.y + 0.5) * CELL, s: 0.6, t: 0 });
                    break;
                case 'spawn':
                    SND.play('spawn');
                    fx.bursts.push({ x: (e.x + 0.5) * CELL, y: (e.y + 0.5) * CELL, s: e.boss ? 0.9 : 0.6, t: 0 });
                    fx.rings.push({ x: (e.x + 0.5) * CELL, y: (e.y + 0.5) * CELL, r: 30, t: 0 });
                    break;
                case 'bounce': {
                    const b = st.bomb;
                    let nx = b.x - e.x, ny = b.y - e.y;
                    const d = Math.hypot(nx, ny) || 1;
                    nx /= d;
                    ny /= d;
                    fx.squash = 0.16;
                    fx.sqAx = Math.abs(nx) > Math.abs(ny) ? 'x' : 'y';
                    fx.puffs.push({ x: e.x * CELL, y: e.y * CELL, nx, ny, t: 0, spark: e.kind === 'stone' || e.kind === 'peg' || e.kind === 'wall' || e.kind === 'lava' });
                    if (e.cell && e.kind !== 'wall')
                        fx.wig.set(e.cell[0] + ',' + e.cell[1], { t: 0, dx: -nx, dy: -ny });
                    SND.play(e.kind === 'slime' ? 'bonk' : e.kind === 'crate' ? 'wood' : 'tok');
                    break;
                }
                case 'bite': {
                    fx.lunges.push({ x: e.x, y: e.y, boss: e.boss, t: 0 });
                    fx.later.push({ t: QA ? 0 : 0.18, fn: () => {
                            const bp = bombPos();
                            fx.bursts.push({ x: bp.x, y: bp.y, s: 0.9, t: 0, red: true });
                            fx.nums.push({ x: bp.x, y: bp.y - 22, n: e.n, t: 0, red: true });
                            fx.shake = 0.25;
                            fx.shakeK = 5;
                            anim($('hpWrap'), 'hurt');
                            fx.biteSum = (fx.biteT > 0 ? fx.biteSum : 0) + e.n;
                            fx.biteT = 4;
                            $('biteTag').textContent = 'Slime bites -' + fmt(fx.biteSum);
                            $('biteTag').classList.add('on');
                            SND.play('bite');
                        } });
                    break;
                }
                case 'drop':
                    boardDrop(e.kind, e.n, e.x, e.y, e.kind === 'coin' ? 8 : -6, Math.random() * 0.08);
                    break;
                case 'wave':
                    if (e.wave !== fx.retry)
                        fx.retry = 0;
                    break;
                case 'clear': {
                    fx.retry = 0;
                    fx.biteT = 0;
                    $('biteTag').classList.remove('on');
                    banner('Stage Clear!', e.bundle ? `First clear: +${e.bundle} powder` : 'Next: ' + Core.stageName(Math.min(Core.LAST, e.s + 1)), 1.8);
                    if (e.bundle) {
                        const b = st.bomb;
                        for (let i = 0; i < 3; i++)
                            boardDrop('powder', i === 0 ? e.bundle - 2 * Math.floor(e.bundle / 3) : Math.floor(e.bundle / 3), b.x - 0.5 + (i - 1) * 0.4, b.y - 0.5, 0, 0.3 + i * 0.08);
                    }
                    SND.play('clear');
                    break;
                }
                case 'fail':
                    banner('Bomb broke!', 'Wave ' + e.wave + ' again.<br>Pull the machine for stronger parts', 2.6);
                    fx.biteT = Math.min(fx.biteT, 2.6);
                    fx.failGlow = 30;
                    fx.retry = e.wave;
                    fx.shake = 0.35;
                    fx.shakeK = 6;
                    SND.play('fail');
                    break;
                case 'world':
                    worldPending = e.w;
                    break;
                case 'stage':
                    fx.seen.clear();
                    fx.lastOpen = null;
                    fx.retry = 0;
                    fx.dropThud = false;
                    if (fx.drawn && !QA)
                        fx.oldBoard = snapBoard();
                    ribbonPending = e.s;
                    break;
                case 'pull': {
                    anim($('slotBtn'), 'pull');
                    anim($('slotBtn'), 'hit');
                    idleT = 0;
                    startSpin(e.items, !!e.auto);
                    if (!e.auto) {
                        SND.play('lever');
                        floatText('-' + e.items.length + ' powder', 300, 48, '#f3e2bd', 13, 'dn', 'powder');
                        if (!QA) {
                            const pr = rectIn($('powderPill'));
                            for (let i = 0; i < e.items.length; i++) {
                                const w = winRect(i);
                                fx.flyers.push({ img: 'pouch', sx: pr.x + 18, sy: pr.y + 16, tx: w.cx, ty: cab.y + 8, s0: 24, s1: 14, t: -0.05 * i });
                            }
                        }
                    }
                    break;
                }
                case 'card': break;
                case 'equip': {
                    SND.play(e.lv1 > e.lv0 ? 'up' : 'equip');
                    const el = slotEls[e.part.slot];
                    equipFeedback(e);
                    if (!QA) {
                        const from = rectIn($('rowNew').querySelector('.tile') || $('card')), to = rectIn(el);
                        fx.flyers.push({ im: iconImg(e.part), sx: from.x + from.w / 2, sy: from.y + from.h / 2, tx: to.x + to.w / 2, ty: to.y + to.h / 2, s0: 46, s1: 34, t: 0, done: () => anim(el, 'flash') });
                        if (e.old && e.part.slot !== 'shell') {
                            const sb = rectIn($('sellBtn'));
                            addDrop('coin', Core.sellValue(e.old), sb.x + sb.w / 2, sb.y + 10, false, 0.1);
                        }
                    }
                    else
                        anim(el, 'flash');
                    break;
                }
                case 'shelve':
                    if (e.why === 'old' && !st.autoPack.on)
                        toast('Old ' + partName(e.part) + ' saved: tap Shell to swap back', 2.6);
                    else if (e.why === 'gift')
                        toast(partName(e.part) + ' saved: tap Shell to wear it', 2.6);
                    break;
                case 'sell': {
                    SND.play('sell');
                    const sb = rectIn($('sellBtn'));
                    if (e.quiet)
                        break;
                    if (st.autoPack.on) {
                        floatText('+' + fmt(e.n) + ' coins', 206, 46, '#ffd23f', 13, 'dn', 'coins');
                        addDrop('coin', e.n, cab.x + cab.w / 2, cab.y + cab.h / 2, false, 0.35);
                    }
                    else {
                        floatText('+' + fmt(e.n), sb.x + 60, sb.y - 6, '#ffd23f');
                        addDrop('coin', e.n, sb.x + sb.w / 2, sb.y + 10, false, 0);
                    }
                    break;
                }
                case 'autostop':
                    if (e.why === 'powder')
                        toast('Auto stopped: out of powder (+1 every minute)', 2.6);
                    else
                        findToast = st.autoPack.stopped === 'resume' ? 'Auto found a better one! It goes on after you pick' : 'Auto found a better one!';
                    if (e.why === 'find') {
                        spin.flash = 1;
                        spin.flashColor = '#7dff6a';
                    }
                    break;
                case 'autounlock':
                    autoUnlockPending = true;
                    break;
                case 'wsunlock': break;
                case 'wsdone':
                    if (e.newReel) {
                        layoutCab(e.reels);
                        anim($('slotBtn'), 'grow');
                    }
                    banner('Machine Lv.' + e.lv + '!', e.newReel ? `+1 reel: ${e.reels} parts per pull` : 'Rarer parts come up more often', 1.8);
                    SND.play('up');
                    fx.shake = 0.25;
                    fx.shakeK = 3;
                    fx.mburst = { t: 0, color: '#ffd23f', big: true, dur: 0.9 };
                    spin.flash = 1;
                    spin.flashColor = '#ffd23f';
                    break;
                case 'tick':
                    if (!QA) {
                        floatText('+1', 352, 40, '#ffe08a', 13, null, 'tick');
                        SND.play('tick');
                    }
                    break;
                case 'sliceEnd':
                    slicePending = true;
                    break;
            }
        }
        if (kills >= 2 && boomAt && st.stage.phase !== 'clear' && !(QA && QA.draw === false)) {
            const bxp = ARENA.x + (boomAt[0] + 0.5) * CELL, byp = ARENA.y + (boomAt[1] + 0.5) * CELL;
            floatText('x' + kills + '!', Math.max(20, Math.min(330, bxp - 14)), byp - 46, kills >= 4 ? '#ff8a3a' : '#ffe14a', 18 + Math.min(4, kills) * 3, 'sm', 'combo');
        }
        kills = 0;
        boomAt = null;
        st.ev.length = 0;
    }
    let kills = 0, boomAt = null, ribbonPending = null, worldPending = null;
    function equipFeedback(e) {
        if (QA && QA.draw === false)
            return;
        fx.bombFlash = 0.5;
        fx.lvPunch = 0.45;
        const bp = bombPos(), x = ARENA.x + bp.x, y = ARENA.y + bp.y - 8, col = rarColor(e.part.rarity);
        fx.rings.push({ x: bp.x, y: bp.y - 8, r: 70, t: 0, c: col }, { x: bp.x, y: bp.y - 8, r: 40, t: -0.08, c: '#ffffff' });
        for (let k = 0; k < 18; k++) {
            const a = Math.random() * Math.PI * 2, sp = 60 + Math.random() * 140;
            fx.sparks.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 90, t: 0, life: 0.5 + Math.random() * 0.4, color: Math.random() < 0.5 ? col : '#fff3b0' });
        }
        const pb = $('plusBand');
        $('pbIco').src = iconSrc(e.part);
        const d = e.lv1 - e.lv0, t = $('pbTxt');
        if (e.part.slot === 'shell') {
            t.textContent = Core.PATTERNS[e.part.pattern].name + ' blast!';
            t.className = 'ol sm';
            t.style.color = col;
        }
        else {
            t.textContent = (d >= 0 ? '+' : '') + fmt(d);
            t.className = 'ol';
            t.style.color = d >= 0 ? '#8dff5a' : '#ff7a6b';
        }
        pb.style.top = (bp.y < 160 ? ARENA.y + 195 : ARENA.y + 40) + 'px';
        anim(pb, 'on');
        const el = slotEls[e.part.slot];
        if (!e.old && e.part.slot !== 'shell') {
            el.classList.add('isnew');
            clearTimeout(el.newT);
            el.newT = setTimeout(() => el.classList.remove('isnew'), 6000);
        }
    }
    function showRibbon(s) {
        const r = $('ribbon'), w = Core.worldOf(s), W = Core.WORLDS[w], inW = Core.stageInWorld(s), boss = inW === W.stages;
        $('ribT').textContent = 'Stage ' + Core.stageName(s) + (boss ? '  BOSS' : '');
        $('ribS').textContent = W.name + (boss ? ': the big slime' : ': stage ' + inW + ' of ' + W.stages);
        r.classList.toggle('boss', boss);
        anim(r, 'on');
        $('banner').classList.remove('on');
        bannerT = 0;
        if (!QA)
            SND.play(boss ? 'jackpot' : 'reel', 2);
    }
    function showWorld(w) {
        const W = Core.WORLDS[w], gift = st.gift;
        $('mWorld').className = 'modal t-' + W.theme;
        $('wName').textContent = 'World ' + (w + 1) + ': ' + W.name;
        $('wDone').textContent = Core.WORLDS[w - 1] ? Core.WORLDS[w - 1].name + ' cleared!' : '';
        $('wNote').textContent = W.theme === 'ice' ? 'Ice pegs: X flames slip between them' : W.theme === 'lava' ? 'Lava rivers: straight flames run the lanes' : '';
        if (gift) {
            $('wGift').style.display = '';
            $('wGiftIco').src = iconSrc(gift);
            $('wGift').querySelector('.bg').src = A(tileOf(gift.rarity));
            $('wGiftNm').textContent = partName(gift);
            $('wGiftNm').style.color = rarColor(gift.rarity);
            $('wGiftSub').textContent = Core.RARITY[gift.rarity].name + '  Flame ' + Core.flame(gift.pattern, gift.rarity) + (Core.C.crit[gift.rarity] ? '  Crit ' + Math.round(Core.C.crit[gift.rarity] * 100) + '%' : '');
        }
        else
            $('wGift').style.display = 'none';
        drawPreview(w);
        show('mWorld');
        SND.play('clear');
        SND.play('jackpot', 3);
        $('mWorld').onclick = () => {
            if (performance.now() - worldAt < 600)
                return;
            SND.play('click');
            closeModal();
            fx.oldBoard = null;
            giftAfterIntro = true;
        };
        worldAt = performance.now();
    }
    let worldAt = 0, giftAfterIntro = false;
    let worldBanner = null, autoUnlockPending = false, slicePending = false;
    let bannerT = 0;
    function banner(t, sub, secs) { const b = $('banner'); b.style.fontSize = t.length > 16 ? '30px' : ''; b.innerHTML = t + (sub ? `<small class="ols">${sub}</small>` : ''); anim(b, 'on'); bannerT = secs || 1.3; }
    function afterBanners() {
        if (QA) {
            if (worldPending != null) {
                worldPending = null;
                if (st.gift) {
                    Core.claimGift(st);
                    handleEvents();
                }
            }
            return;
        }
        if (giftAfterIntro && st.stage.phase !== 'intro') {
            giftAfterIntro = false;
            if (st.gift) {
                Core.claimGift(st);
                handleEvents();
            }
        }
        if (st.gift && !giftAfterIntro && worldPending == null && openModal !== 'mWorld')
            worldPending = st.gift.gift;
        if (ribbonPending != null && !paused() && worldPending == null) {
            showRibbon(ribbonPending);
            ribbonPending = null;
        }
        if (bannerT > 0)
            return;
        if (worldPending != null && !openModal) {
            const w = worldPending;
            worldPending = null;
            showWorld(w);
            return;
        }
        if (autoUnlockPending) {
            autoUnlockPending = false;
            anim($('autoBtn'), 'pop');
            toast('Auto unlocked!', 2.2);
            SND.play('up');
            return;
        }
        if (slicePending && !ended) {
            slicePending = false;
            showEnd(false);
        }
    }
    let openModal = null;
    function show(id) { closeModal(); openModal = id; $(id).classList.add('on'); }
    function closeModal() { if (openModal)
        $(openModal).classList.remove('on'); openModal = null; }
    document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => { SND.play('click'); closeModal(); });
    document.querySelectorAll('.modal').forEach(m => m.addEventListener('click', ev => { if (ev.target === m && m.id !== 'mOff' && m.id !== 'mEnd' && m.id !== 'mWorld')
        closeModal(); }));
    function renderWs() {
        const c = Core.wsCost(st), lv = st.ws.lv;
        const now = Core.ODDS[Math.min(Core.ODDS.length - 1, lv - 1)], nx = Core.ODDS[Math.min(Core.ODDS.length - 1, lv)];
        const key = [lv, c != null && st.coins >= c, fmt(st.coins)].join('|');
        if (last.ws === key)
            return;
        last.ws = key;
        let rows = '';
        Core.RARITY.forEach((r, i) => { if (now[i] || nx[i])
            rows += `<tr class="${nx[i] > now[i] ? 'up' : ''}"><td style="color:${rarColor(i)}">${r.name}</td><td>${now[i]}%</td><td>${c == null ? '' : nx[i] + '%'}</td></tr>`; });
        let h = `<div class="row"><span>Part odds</span><span class="muted">Lv.${lv} now${c == null ? '' : ` / Lv.${lv + 1}`}</span></div><table class="odds">${rows}</table>`;
        if (c == null)
            h += '<p class="muted">Max level in this prototype.</p>';
        else {
            const ok = st.coins >= c;
            h += `<div class="row" style="margin-top:10px"><span>Upgrade to Lv.${lv + 1}</span><span class="muted">${ok ? 'instant' : 'you have ' + fmt(st.coins)}</span></div>`;
            h += `<button class="medbtn ${ok ? '' : 'dis'}" id="wsUp"><img src="${A('btn_yellow')}" alt=""><span class="ol"><img src="${A('coin')}" alt="" style="display:inline;width:20px;height:20px;vertical-align:-4px"> ${fmt(c)}</span></button>`;
        }
        $('wsBody').innerHTML = h;
        const up = $('wsUp');
        if (up)
            up.onclick = () => { if (Core.wsUpgrade(st)) {
                closeModal();
                handleEvents();
                last.ws = null;
                renderWs();
            }
            else {
                SND.play('no');
                toast('Not enough coins');
            } };
    }
    const SETTINGS = [
        { k: 'enemyHp', label: 'Slime HP', opts: [[0.7, 'x0.7'], [1, 'x1'], [1.4, 'x1.4']] },
        { k: 'enemyAtk', label: 'Slime bite', opts: [[0.6, 'x0.6'], [1, 'x1'], [1.5, 'x1.5']] },
        { k: 'shellChance', label: 'Shell share of spins', opts: [[0.11, '11%'], [0.22, '22%'], [0.33, '33%']] },
        { k: 'firstClear', label: 'First-clear powder', opts: [[3, '3'], [6, '6'], [12, '12']] },
        { k: 'pouchChance', label: 'Crate drops powder', opts: [[0, 'Never'], [0.15, '15%'], [0.3, '30%']] },
        { k: 'powderMin', label: 'Powder clock', opts: [[30, '30 s'], [60, '1 min']] },
        { k: 'autoAt', label: 'Auto unlocks after', opts: [[6, '1-5'], [11, '1-10'], [Core.LAST + 1, 'Never']] },
        { k: 'autoResume', label: 'After a find, Auto', opts: [[true, 'Goes on'], [false, 'Stops']] },
    ];
    function seg(attr, cur, opts) { return '<div class="seg">' + opts.map(([v, l]) => `<button ${attr} data-v='${JSON.stringify(v)}' class="${cur === v ? 'on' : ''}">${l}</button>`).join('') + '</div>'; }
    function renderSet() {
        let h = `<div class="row"><span style="font-size:13px">Game speed</span>${seg('data-speed', speed, [[0.25, 'x0.25'], [1, 'x1'], [2, 'x2'], [4, 'x4']])}</div>`;
        h += `<div class="row"><span style="font-size:13px">Sound</span>${seg('data-sound', !!prefs.sound, [[true, 'On'], [false, 'Off']])}</div>`;
        for (const s of SETTINGS)
            h += `<div class="row"><span style="font-size:13px">${s.label}</span>${seg(`data-k="${s.k}"`, st.set[s.k], s.opts)}</div>`;
        h += `<div class="row"><span style="font-size:13px">Pretend I was away</span><div class="seg"><button data-skip="600">+10m</button><button data-skip="3600">+1h</button><button data-skip="10800">+3h</button></div></div>`;
        h += `<div class="row"><span style="font-size:13px">Jump to stage</span><div class="seg"><button data-jump="6">1-6</button><button data-jump="10">1-10</button><button data-jump="11">2-1</button><button data-jump="16">3-1</button></div></div>`;
        h += `<div class="row"><span style="font-size:13px">Tutorial</span><div class="seg"><button id="tutAgain">Replay</button></div></div>`;
        h += `<div class="row"><span style="font-size:13px">Progress</span><div class="seg"><button id="resetBtn">Reset</button></div></div>`;
        $('setBody').innerHTML = h;
        const q = s => $('setBody').querySelectorAll(s);
        q('[data-k]').forEach(b => b.onclick = () => {
            SND.play('click');
            st.set[b.dataset.k] = JSON.parse(b.dataset.v);
            renderSet();
            writeSave();
        });
        q('[data-speed]').forEach(b => b.onclick = () => { SND.play('click'); speed = JSON.parse(b.dataset.v); renderSet(); });
        q('[data-sound]').forEach(b => b.onclick = () => { prefs.sound = JSON.parse(b.dataset.v); savePrefs(); SND.play('click'); renderSet(); });
        q('[data-skip]').forEach(b => b.onclick = () => { SND.play('click'); closeModal(); offerOffline(awayOffer + +b.dataset.skip); });
        q('[data-jump]').forEach(b => b.onclick = () => { SND.play('click'); jump(+b.dataset.jump); closeModal(); });
        $('tutAgain').onclick = () => { SND.play('click'); tutDone = new Set(); saveTut(); closeModal(); toast('Tutorial will show again'); };
        $('resetBtn').onclick = () => {
            if (!confirm('Reset all progress?'))
                return;
            const set = st.set;
            st = Core.create({ settings: set, rng: RNG });
            ended = false;
            awayOffer = 0;
            lastLV = null;
            cardKey = undefined;
            resetView();
            closeModal();
            writeSave();
        };
    }
    function resetView() { for (const k in slotEls)
        slotEls[k]._k = null; for (const k in last)
        delete last[k]; fx.seen.clear(); fx.drops = []; inflight.powder = inflight.coin = 0; fx.retry = 0; fx.failGlow = 0; fx.lastOpen = null; fx.biteT = 0; }
    function jump(s) {
        const d = Core.save(st);
        d.s = s;
        d.best = Math.max(d.best, s);
        if (d.gift && d.gift.gift !== Core.worldOf(s))
            d.gift = null;
        for (let i = 1; i < s; i++)
            d.cleared[i] = true;
        if (openModal === 'mWorld')
            closeModal();
        worldPending = null;
        giftAfterIntro = false;
        st = Core.load(d, { rng: RNG });
        cardKey = undefined;
        resetView();
        writeSave();
    }
    function offerOffline(secs) {
        const r = Core.offline(st, secs);
        if (!r)
            return false;
        awayOffer = r.secs;
        const capped = r.used < r.secs;
        $('offBody').innerHTML = `<p style="text-align:center;margin:0">You were away ${fmtTime(r.secs)}${capped ? ` (counts ${st.set.powderCapH}h max)` : ''}.</p>`
            + `<p class="muted" style="text-align:center;margin:2px 0">Powder kept filling, 1 per minute. Your bomb kept blasting for coins.</p>`
            + `<div class="reward ol"><div><img src="${A('pouch')}" alt=""><span id="offP">+${fmt(r.powder)}</span></div><div><img src="${A('coin')}" alt=""><span id="offC">+${fmt(r.coins)}</span></div></div>`
            + (r.powder === 0 ? `<p class="muted" style="text-align:center;margin:0">Powder store is full (${Core.powderCap(st)}).</p>` : '')
            + `<button class="medbtn" id="offGo"><img src="${A('btn_yellow')}" alt=""><span class="ol">Collect</span></button>`;
        show('mOff');
        $('offGo').onclick = () => {
            const r = Core.offline(st, awayOffer) || { powder: 0, coins: 0 };
            const gotP = Core.claimOffline(st, r);
            awayOffer = 0;
            closeModal();
            SND.play('up');
            if (st.stage.phase === 'fail')
                st.stage.phaseT = 0;
            if (r.coins > 0)
                floatText('+' + fmt(r.coins) + ' coins', 206, 46, '#ffd23f', 14, 'dn', 'coins', true);
            if (gotP > 0)
                floatText('+' + fmt(gotP) + ' powder', 300, 48, '#f3e2bd', 14, 'dn', 'powder', true);
            for (let i = 0; i < 8; i++) {
                const kind = i % 2 ? 'coin' : 'powder', tot = kind === 'powder' ? gotP : r.coins;
                const n = Math.floor(tot / 4) + (i < 2 ? tot % 4 : 0);
                if (n > 0)
                    addDrop(kind, n, 195 + (i - 4) * 12, 330, true, i * 0.06);
            }
            writeSave();
        };
        return true;
    }
    function liveOffer(dt) {
        awayOffer += dt;
        const r = Core.offline(st, awayOffer);
        if (!r)
            return;
        const p = $('offP'), c = $('offC'), tp = '+' + fmt(r.powder), tc = '+' + fmt(r.coins);
        if (p && p.textContent !== tp)
            p.textContent = tp;
        if (c && c.textContent !== tc)
            c.textContent = tc;
    }
    function settleAway(sinceMs) {
        const secs = Math.max(0, (Date.now() - sinceMs) / 1000);
        if (offerOffline(awayOffer + secs))
            return;
        const t = st.powderT + secs, n = Math.floor(t / st.set.powderMin);
        st.powderT = t - n * st.set.powderMin;
        st.powder = Math.max(st.powder, Math.min(Core.powderCap(st), st.powder + n));
    }
    function showEnd(qa, win) {
        ended = true;
        const t = fmtTime(st.t);
        if (qa)
            $('endTitle').textContent = win ? 'All worlds clear!' : 'So close!';
        else
            $('endTitle').textContent = 'All worlds clear!';
        const line = `LV.${fmt(Core.lv(st))}  Machine Lv.${st.ws.lv}  Shell: ${Core.PATTERNS[st.eq.shell.pattern].name}`;
        $('endBody').innerHTML = (win || !qa
            ? `<p style="text-align:center">You cleared 1-1 to ${Core.stageName(Core.LAST)} in ${t}.</p>`
            : `<p style="text-align:center">Reached ${Core.stageName(st.best)} in ${t}.</p>`)
            + `<p class="muted" style="text-align:center">${line}</p>`
            + (qa ? '' : `<p class="muted" style="text-align:center">That is every world for now. ${Core.stageName(Core.LAST)} keeps going if you want to farm.</p><button class="medbtn" id="endGo"><img src="${A('btn_yellow')}" alt=""><span class="ol">Keep playing</span></button>`);
        show('mEnd');
        const go = $('endGo');
        if (go)
            go.onclick = () => { SND.play('click'); closeModal(); writeSave(); };
    }
    let tutDone = (() => { try {
        return new Set(JSON.parse(localStorage.getItem(TUT_KEY) || '[]'));
    }
    catch (e) {
        return new Set();
    } })();
    if (params.get('tut') === '1')
        tutDone = new Set();
    const TUT_OFF = QA || params.get('tut') === '0';
    function saveTut() { try {
        localStorage.setItem(TUT_KEY, JSON.stringify([...tutDone]));
    }
    catch (e) { } }
    const cardUp = () => st.pending && $('card').classList.contains('on');
    const TUT = [
        { id: 'anvil', when: () => !st.pending && !openModal && st.packs === 0 && st.powder >= 1, el: () => $('slotBtn') },
        { id: 'equip', when: () => cardUp() && st.packs === 1 && st.from === 'pack', el: () => $('equipBtn'), hole: () => $('card') },
        { id: 'gift', when: () => cardUp() && st.from === 'gift', el: () => $('equipBtn'), hole: () => $('card') },
        { id: 'shell', when: () => cardUp() && st.from === 'pack' && st.pending.slot === 'shell' && Core.isUpgrade(st, st.pending), el: () => $('equipBtn'), hole: () => $('card') },
        { id: 'ws', when: () => !st.pending && !openModal && st.ws.open && Core.wsCost(st) != null && st.coins >= Core.wsCost(st), el: () => $('wsBtn') },
        { id: 'wsUp', when: () => openModal === 'mWs' && $('wsUp') && st.coins >= Core.wsCost(st), el: () => $('wsUp') },
        { id: 'rack', when: () => !st.pending && !openModal && Core.rackAlert(st), el: () => $('shellSlot') },
        { id: 'rackEq', when: () => cardUp() && st.from === 'rack' && Core.isUpgrade(st, st.pending), el: () => $('equipBtn'), hole: () => $('card') },
        { id: 'auto', when: () => !st.pending && !openModal && Core.autoUnlocked(st) && !st.autoPack.on && st.powder >= 1, el: () => $('autoBtn') },
    ];
    let tutCur = null, tutSettle = 0;
    function tutUpdate(dt) {
        if (TUT_OFF || !st)
            return;
        if (tutCur) {
            if (!tutCur.when())
                hideTut();
            else
                placeTut();
            return;
        }
        if (bannerT > 0 || worldPending != null || autoUnlockPending || fx.flyers.length || spin.on || st.stage.phase === 'intro' || giftAfterIntro) {
            tutSettle = 0;
            return;
        }
        const s = TUT.find(t => !tutDone.has(t.id) && t.when());
        if (!s) {
            tutSettle = 0;
            return;
        }
        if ((tutSettle += dt) < 0.35)
            return;
        tutCur = s;
        $('tut').classList.add('on');
        placeTut();
    }
    function placeTut() {
        const t = tutCur, el = t.el(), hole = rectIn((t.hole ? t.hole() : el));
        const pad = t.hole ? 0 : 6;
        Object.assign($('tutHole').style, { left: (hole.x - pad) + 'px', top: (hole.y - pad) + 'px', width: (hole.w + pad * 2) + 'px', height: (hole.h + pad * 2) + 'px' });
        const r = rectIn(el), hand = $('tutHand'), below = r.y + r.h + 64 < 840;
        hand.classList.toggle('down', !below);
        hand.style.left = (r.x + r.w / 2 - 15) + 'px';
        hand.style.top = (below ? r.y + r.h * 0.72 : r.y - 62 + r.h * 0.45) + 'px';
        t.box = { x: hole.x - pad, y: hole.y - pad, w: hole.w + pad * 2, h: hole.h + pad * 2 };
        const x1 = t.box.x, y1 = t.box.y, x2 = x1 + t.box.w, y2 = y1 + t.box.h;
        $('tutDim').style.clipPath = `polygon(0 0, 0 100%, ${x1}px 100%, ${x1}px ${y1}px, ${x2}px ${y1}px, ${x2}px ${y2}px, ${x1}px ${y2}px, ${x1}px 100%, 100% 100%, 100% 0)`;
    }
    function hideTut() { tutCur = null; $('tut').classList.remove('on'); }
    $('tut').addEventListener('click', ev => {
        if (!tutCur)
            return;
        const a = app.getBoundingClientRect(), s = a.width / 390, x = (ev.clientX - a.left) / s, y = (ev.clientY - a.top) / s, b = tutCur.box;
        if (x < b.x || y < b.y || x > b.x + b.w || y > b.y + b.h) {
            anim($('tutHole'), 'miss');
            SND.play('no');
            return;
        }
        $('tut').style.pointerEvents = 'none';
        const under = document.elementFromPoint(ev.clientX, ev.clientY);
        $('tut').style.pointerEvents = '';
        const btn = under && under.closest('button');
        if (!btn)
            return;
        tutDone.add(tutCur.id);
        saveTut();
        hideTut();
        btn.click();
    });
    const busy = () => Core.busy(st);
    $('slotBtn').onclick = () => {
        if (qaDone || QA)
            return;
        if (spin.on && !spin.fast) {
            skipSpin();
            SND.play('click');
            return;
        }
        if (busy()) {
            if (cardUp())
                anim($('card'), 'nudge');
            SND.play('no');
            return;
        }
        if (st.powder < 1) {
            anim($('slotBtn'), 'shake');
            SND.play('no');
            toast('No powder: +1 every minute, more from stage clears');
            return;
        }
        fx.failGlow = 0;
        Core.pull(st);
        handleEvents();
    };
    $('equipBtn').onclick = () => { if (!QA && st.pending && !cardFresh()) {
        idleT = 0;
        Core.equip(st);
        handleEvents();
    } };
    $('sellBtn').onclick = () => { if (!QA && st.pending && !cardFresh()) {
        idleT = 0;
        Core.sell(st);
        handleEvents();
    } };
    $('shellSlot').onclick = () => {
        if (QA)
            return;
        if (busy()) {
            anim($('card'), 'nudge');
            SND.play('no');
            return;
        }
        SND.play('click');
        if (Core.rackBest(st)) {
            Core.openRack(st);
            handleEvents();
            return;
        }
        const p = st.eq.shell;
        toast(`${partName(p)}  ${Core.RARITY[p.rarity].name}  Tiles hit ${Core.hitsHere(st).toFixed(1)}`, 2.4);
    };
    $('wsBtn').onclick = () => { if (st.pending && !QA) {
        anim($('wsBtn'), 'shake');
        SND.play('no');
        return;
    } SND.play('click'); last.ws = null; show('mWs'); renderWs(); };
    $('autoBtn').onclick = () => {
        if (QA)
            return;
        if (st.pending) {
            anim($('autoBtn'), 'shake');
            SND.play('no');
            return;
        }
        if (!Core.autoUnlocked(st)) {
            anim($('autoBtn'), 'shake');
            SND.play('no');
            toast(st.set.autoAt > Core.LAST ? 'Auto is off in Tester settings' : `Clear ${Core.stageName(st.set.autoAt - 1)} to unlock Auto`);
            return;
        }
        const a = st.autoPack;
        if (!a.on && st.powder < 1) {
            SND.play('no');
            toast('No powder: +1 every minute');
            return;
        }
        SND.play('click');
        a.on = !a.on;
        a.timer = 0.3;
        a.stopped = null;
        toast(a.on ? 'Auto on: pulls by itself, stops on a better part' : 'Auto off');
    };
    $('gear').onclick = () => { SND.play('click'); show('mSet'); renderSet(); };
    $('shopBtn').onclick = () => toast('Shop is not in this prototype');
    document.querySelectorAll('#nav .lockd').forEach(b => b.onclick = () => toast('Locked in this prototype'));
    function qaStep(dt) {
        botT -= dt;
        if (botT <= 0) {
            Core.botStep(st, QA.bot === 'good' ? 'good' : 'careless');
            botT = QA_GAP;
        }
        if (st.cleared[Core.LAST])
            finishQA(true);
        else if (st.t >= QA_LIMIT)
            finishQA(false);
    }
    function finishQA(win) {
        qaDone = true;
        const g = st.stage, frac = g.s === st.best ? (g.wave - 1) / Core.C.waves : 0;
        const margin = win ? (QA_LIMIT - st.t) / QA_LIMIT : -(1 - (st.best - 1 + frac) / Core.LAST);
        showEnd(true, win);
        QA.result = { result: win ? 'win' : 'lose', margin: +margin.toFixed(4) };
        if (typeof QA.mark === 'function')
            QA.mark('payoff');
    }
    let acc = 0, lastNow = 0;
    function simStep(dt) {
        if (qaDone)
            return;
        Core.step(st, dt);
        if (QA)
            qaStep(dt);
        handleEvents();
    }
    function paused() { return !QA && (!!tutCur || !!openModal || worldPending != null || (!!cardUp() && !st.autoPack.on)); }
    function advance(dtReal) {
        if (paused()) {
            acc = 0;
            if (openModal === 'mOff')
                liveOffer(dtReal * speed);
            else
                Core.tickPowder(st, dtReal * speed);
            handleEvents();
            return;
        }
        if (fx.hitstop > 0) {
            fx.hitstop -= dtReal;
            return;
        }
        acc += dtReal * speed;
        let n = 0;
        while (acc >= 1 / 60 && n++ < 480) {
            acc -= 1 / 60;
            simStep(1 / 60);
        }
    }
    function render(dtReal) {
        vt += dtReal;
        if (fx.failGlow > 0)
            fx.failGlow -= dtReal;
        if (fx.later.length) {
            const d = paused() ? 0 : dtReal;
            fx.later = fx.later.filter(l => (l.t -= d) > 0 || (l.fn(), false));
        }
        if (!st.pending && !openModal)
            idleT += dtReal;
        if (QA && QA.draw === false)
            return;
        if (toastT > 0 && (toastT -= dtReal) <= 0)
            $('toast').classList.remove('on');
        if (fx.biteT > 0 && (fx.biteT -= dtReal) <= 0)
            $('biteTag').classList.remove('on');
        if (toastT > 0) {
            $('toast').classList.toggle('hi', !!st.pending);
            $('toast').classList.toggle('mod', openModal === 'mSet');
        }
        if (bannerT > 0 && (bannerT -= dtReal) <= 0)
            $('banner').classList.remove('on');
        afterBanners();
        drawReels(dtReal);
        renderHud();
        renderCard();
        drawArena(paused() ? 0 : dtReal, dtReal);
        drawFx(dtReal);
        tutUpdate(dtReal);
    }
    function tick(ms) {
        const dt = ms / 1000;
        advance(dt);
        render(dt);
    }
    function frame(now) {
        const dt = Math.min(0.1, (now - (lastNow || now)) / 1000);
        lastNow = now;
        tick(dt * 1000);
        requestAnimationFrame(frame);
    }
    function fit() {
        const s = Math.min(innerWidth / 390, innerHeight / 844);
        app.style.transform = `translate(-50%, -50%) scale(${s})`;
    }
    addEventListener('resize', fit);
    fit();
    loadAll().then(() => {
        if (QA) {
            QA.ready = true;
            st = Core.create({ rng: Math.random, difficulty: QA.difficulty || 1 });
        }
        else {
            const d = params.get('fresh') === '1' ? null : readSave();
            st = d ? Core.load(d, { rng: RNG }) : null;
            if (st) {
                st.t = d.t || 0;
                ended = !!d.ended;
                awayOffer = d.away || 0;
                settleAway(d.lastSeen || Date.now());
            }
            else
                st = Core.create({ rng: RNG });
            st.ev.length = 0;
            setInterval(writeSave, 3000);
            addEventListener('pagehide', writeSave);
            document.addEventListener('visibilitychange', () => {
                if (document.hidden) {
                    if (!hiddenAt)
                        hiddenAt = Date.now();
                    writeSave();
                    return;
                }
                if (!hiddenAt)
                    return;
                const since = hiddenAt;
                hiddenAt = 0;
                lastNow = 0;
                settleAway(since);
                writeSave();
            });
        }
        window.GAME = {
            get st() { return st; }, Core, tick, offerOffline, save: writeSave, jump,
            replace(d) { st = Core.load(d, { rng: RNG }); st.t = d.t || 0; ended = !!d.ended; lastLV = null; cardKey = undefined; resetView(); writeSave(); },
            get tut() { return tutCur ? tutCur.id : null; }, get speed() { return speed; }, set speed(v) { speed = v; },
        };
        render(0);
        if (!MANUAL)
            requestAnimationFrame(frame);
    });
})();
