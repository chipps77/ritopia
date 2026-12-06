/* 小希 — 🍐TOPIA 網站寵物
   解鎖：訪客在網站上看滿 424 秒（只算分頁開著、看得到的時間，換頁不歸零），解鎖後會記住。
   電腦版（側欄在左邊）：解鎖當下側欄如果展開就自己縮回；側欄縮著時小希從左邊緣「左邊探頭」，
     點她 → 側欄打開，她站在側欄底部揮手。把她拖出側欄就能在整個網頁上玩；拖回側欄或點虛線圈圈就回家。
   手機版（側欄在下面）：小希從下方欄「下方冒頭」，點她 → 她跳出來；把她拖回下方欄就回去。
   玩法：點一下揮手｜連點 5 下氣噗噗｜她跑步時點她 → 邊跑邊哭逃走
         ← → 鍵讓她跑｜跑步時按空白鍵 → 跌倒，之後五次跑步都邊跑邊哭
         一分鐘不動網頁 → 先失落再抱膝放空｜讀訪談內文時 → 她走到右下角看漫畫
   這個檔案獨立運作，不改動網站原本的任何程式。 */
(function () {
  'use strict';
  if (window.Xiaoxi) return;

  var SCRIPT = document.currentScript;
  var BASE = (SCRIPT && SCRIPT.src) ? SCRIPT.src.replace(/[^\/?#]*([?#].*)?$/, '') : 'xiaoxi/';
  var SPR = BASE + 'sprites/';
  var UNLOCK_SEC = 424;
  var K_T = 'ritopia-xiaoxi-seconds', K_U = 'ritopia-xiaoxi-unlocked';
  var S = 0.62;              /* sprite pixels → screen pixels（小希的大小） */
  var MOPE_MS = 60000;
  var READ_AFTER = 3;        /* 打開訪談內文幾秒後她去看漫畫 */
  var META = {"stand":{"w":117,"h":198,"n":1,"d":[1000]},"look":{"w":142,"h":195,"n":16,"d":[200,200,200,200,200,200,200,200,200,200,200,200,200,200,200,200]},"check":{"w":130,"h":198,"n":6,"d":[280,240,280,240,280,520]},"comic":{"w":117,"h":193,"n":5,"d":[4400,160,120,160,160]},"wave":{"w":138,"h":198,"n":4,"d":[160,120,160,280]},"sad":{"w":124,"h":198,"n":8,"d":[160,120,160,120,160,120,160,240]},"dash":{"w":144,"h":196,"n":8,"d":[80,80,80,80,80,80,80,80]},"cry":{"w":134,"h":196,"n":8,"d":[80,80,80,80,80,80,80,80]},"angry":{"w":116,"h":198,"n":1,"d":[1000]},"flop":{"w":213,"h":114,"n":1,"d":[1000]},"hug":{"w":124,"h":166,"n":1,"d":[1000]},"dangle":{"w":115,"h":198,"n":5,"d":[120,120,120,120,120]},"up":{"w":106,"h":195,"n":1,"d":[1000]},"arms":{"w":135,"h":194,"n":1,"d":[1000]},"land":{"w":107,"h":198,"n":1,"d":[1000]},"settle":{"w":108,"h":196,"n":1,"d":[1000]},"peekhead":{"w":144,"h":131,"n":1,"d":[1000],"offs":[0,10,20,30,39,47,55,62,66,69,70,68,66,61,53,44,34,24,13,2],"pd":[40,40,40,40,40,40,40,40,40,40,1400,40,40,40,40,40,40,40,40,40],"g":1.2784},"yStand":{"w":102,"h":180,"n":1,"d":[1000]},"yLook":{"w":109,"h":180,"n":16,"d":[200,200,200,200,200,200,200,200,200,200,200,200,200,200,200,200]},"yDangle":{"w":119,"h":180,"n":5,"d":[120,120,120,120,120]},"yUp":{"w":100,"h":179,"n":1,"d":[1000]},"yArms":{"w":116,"h":177,"n":1,"d":[1000]},"yLand":{"w":102,"h":180,"n":1,"d":[1000]},"ySettle":{"w":102,"h":180,"n":1,"d":[1000]},"duoHug":{"w":212,"h":198,"n":3,"d":[360,400,1480],"offL":-46.3,"offR":56.6},"duoHand":{"w":197,"h":200,"n":4,"d":[440,440,440,440],"offL":-45.9,"offR":51.9},"duoCarry":{"w":172,"h":243,"n":8,"d":[80,80,80,80,80,80,80,80]},"yPeek":{"w":148,"h":132,"n":1,"d":[1000],"vis":[7,26,45,64,82,99,113,125,133,139,140,139,133,123,108,92,74,54,34,13],"pd":[40,40,40,40,40,40,40,40,40,40,1400,40,40,40,40,40,40,40,40,40],"g":0.6054}};

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function now() { return performance.now(); }

  var seconds = parseInt(lsGet(K_T) || '0', 10) || 0;
  var unlocked = lsGet(K_U) === '1';
  var mqDesk = window.matchMedia ? window.matchMedia('(min-width:861px)') : { matches: true };
  function isDesk() {
    var g = document.getElementById('guide');
    if (g) { try { return getComputedStyle(g).position !== 'fixed'; } catch (e) {} }
    return mqDesk.matches;
  }

  /* ---------- styles ---------- */
  var css = '' +
    '.xx-pet{position:fixed;left:0;top:0;z-index:35;pointer-events:none;display:none;will-change:transform}' +
    '.xx-pet.on{display:block}' +
    '.xx-rot,.xx-br{position:absolute;inset:0}' +
    '.xx-rot{transform-origin:50% 100%}' +
    '.xx-br{transform-origin:50% 100%}' +
    '.xx-pet.breath .xx-br{animation:xx-breath 2.6s ease-in-out infinite}' +
    '@keyframes xx-breath{0%,100%{transform:none}50%{transform:scale(1.012,1.022)}}' +
    '.xx-spr{position:absolute;inset:0;background-repeat:no-repeat;pointer-events:auto;cursor:grab;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    '.xx-pet.drag .xx-spr{cursor:grabbing}' +
    '.xx-pet.flip .xx-spr{transform:scaleX(-1)}' +
    '.xx-pet.squash .xx-rot{animation:xx-squash .28s ease-out}' +
    '@keyframes xx-squash{0%{transform:scale(1.12,.86)}100%{transform:none}}' +
    '.xx-peek{position:fixed;overflow:hidden;display:none;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '.xx-peek.on{display:block}' +
    '.xx-peek .xx-head{position:absolute;background-repeat:no-repeat;transition:transform .45s cubic-bezier(.3,1.5,.5,1)}' +
    '.xx-peek.out .xx-head{transition:transform .35s ease-in}' +
    '.xx-peek.left{left:0;z-index:35}' +
    '.xx-peek.left .xx-head{left:0;transform-origin:30% 60%}' +
    '.xx-peek.bottom{z-index:29}' +
    '.xx-peek.bottom .xx-head{left:50%;top:0}' +
    '.xx-spot{position:fixed;z-index:34;width:62px;height:16px;margin:-8px 0 0 -31px;border:2px dashed var(--muted,#888);border-radius:50%;opacity:.55;display:none;cursor:pointer;padding:0;background:none}' +
    '.xx-spot:hover{opacity:1}' +
    '.xx-spot.on{display:block}' +
    '.xx-fx{position:fixed;z-index:35;pointer-events:none;border-radius:50%;background:rgba(170,170,170,.75);animation:xx-dust .55s ease-out forwards}' +
    '@keyframes xx-dust{0%{transform:translate(-50%,-50%) scale(.4);opacity:.9}100%{transform:translate(calc(-50% + var(--dx,0px)),calc(-50% - 10px)) scale(1.4);opacity:0}}' +
    '.xx-tear{position:fixed;z-index:35;pointer-events:none;width:4px;height:4px;background:#9fd8f7;animation:xx-tear .55s linear forwards}' +
    '@keyframes xx-tear{0%{transform:translate(0,0);opacity:1}70%{opacity:.9}100%{transform:translate(var(--dx,20px),var(--dy,4px));opacity:0}}' +
    '.xx-prog{position:fixed;z-index:31;display:none;pointer-events:none;font-family:inherit}' +
    '.xx-prog.on{display:block}' +
    '.xx-prog .xx-pn{display:block;margin:0 0 6px;color:var(--muted,#888);font-size:12px;line-height:1;font-variant-numeric:tabular-nums;text-align:right}' +
    '.xx-prog .xx-pt{display:block;height:4px;border-radius:2px;background:var(--surface-2,#e5e5e5);overflow:hidden}' +
    '.xx-prog .xx-pf{display:block;height:100%;width:0;border-radius:2px;background:var(--ink,#0f0f0f);transition:width .6s linear}' +
    '.xx-prog.xx-mini .xx-pn{font-size:10px;text-align:center;white-space:nowrap}' +
    '.xx-prog.line .xx-pn{display:none}' +
    '.xx-prog.line .xx-pt{height:2px;border-radius:0;background:transparent}' +
    '.xx-prog.line .xx-pf{border-radius:0}' +
    '.xx-mprog{display:block;margin:4px 0 18px}' +
    '.xx-mprog .xx-pn{display:block;margin:0 0 6px;color:var(--muted,#888);font-size:12px;line-height:1;font-variant-numeric:tabular-nums;text-align:right}' +
    '.xx-mprog .xx-pt{display:block;height:4px;border-radius:2px;background:var(--surface-2,#e5e5e5);overflow:hidden}' +
    '.xx-mprog .xx-pf{display:block;height:100%;width:0;border-radius:2px;background:var(--ink,#0f0f0f);transition:width .6s linear}' +
    '.xx-opt{display:none;align-items:center;gap:8px;font:inherit;font-size:13px;color:var(--ink,#0f0f0f);cursor:pointer;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}' +
    '.xx-opt.on{display:flex}' +
    '.xx-opt.fx{position:fixed;z-index:31}' +
    '.xx-opt.flow{margin:4px 0 18px}' +
    '.xx-opt input{-webkit-appearance:none;appearance:none;flex:none;width:16px;height:16px;margin:0;border:1.5px solid var(--muted,#888);border-radius:4px;background:transparent;display:grid;place-content:center;cursor:pointer;transition:background .15s,border-color .15s}' +
    '.xx-opt input::after{content:"";width:4px;height:8px;margin-top:-2px;border:solid var(--bg,#fff);border-width:0 2px 2px 0;transform:rotate(45deg) scale(0);transition:transform .15s}' +
    '.xx-opt input:checked{background:var(--ink,#0f0f0f);border-color:var(--ink,#0f0f0f)}' +
    '.xx-opt input:checked::after{transform:rotate(45deg) scale(1)}' +
    '.xx-opt input:focus-visible{outline:2px solid var(--ink,#0f0f0f);outline-offset:2px}' +
    '.xx-skip{position:fixed;z-index:31;display:none;height:28px;padding:0 12px;border:0;border-radius:14px;background:var(--surface-2,#e5e5e5);color:var(--ink,#0f0f0f);font:inherit;font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap}' +
    '.xx-skip:hover{background:var(--surface,#f2f2f2)}' +
    '.xx-skip.on{display:block}' +
    '.xx-heart{position:fixed;z-index:36;pointer-events:none;color:#ff4d6d;line-height:1;transform:translate(-50%,0);animation:xx-heart 1.4s ease-out forwards}' +
    '@keyframes xx-heart{0%{transform:translate(-50%,0) scale(.5);opacity:0}15%{opacity:1}100%{transform:translate(calc(-50% + var(--dx,0px)),-70px) scale(1.25) rotate(var(--rt,10deg));opacity:0}}' +
    '@media (prefers-reduced-motion:reduce){.xx-pet.breath .xx-br{animation:none}}';

  /* ---------- elements ---------- */
  var pet, rot, br, spr, peek, head, spot, prog, skipBtn;
  var K_OFF = 'ritopia-xiaoxi-off', petOff = lsGet(K_OFF) === '1';   /* 訪客可以取消顯示寵物 */
  var optFx, optFlow;
  function makeEls() {
    var st = document.createElement('style'); st.id = 'xiaoxi-style'; st.textContent = css;
    document.head.appendChild(st);
    pet = document.createElement('div'); pet.className = 'xx-pet'; pet.setAttribute('aria-hidden', 'true');
    rot = document.createElement('div'); rot.className = 'xx-rot';
    br = document.createElement('div'); br.className = 'xx-br';
    spr = document.createElement('div'); spr.className = 'xx-spr';
    br.appendChild(spr); rot.appendChild(br); pet.appendChild(rot);
    peek = document.createElement('button'); peek.type = 'button'; peek.className = 'xx-peek';
    peek.setAttribute('aria-label', '小希');
    head = document.createElement('div'); head.className = 'xx-head';
    peek.appendChild(head);
    spot = document.createElement('button'); spot.type = 'button'; spot.className = 'xx-spot';
    spot.title = '叫小希回家'; spot.setAttribute('aria-label', '叫小希回家');
    prog = document.createElement('div'); prog.className = 'xx-prog'; prog.setAttribute('aria-hidden', 'true');
    prog.innerHTML = '<span class="xx-pn"></span><span class="xx-pt"><span class="xx-pf"></span></span>';
    skipBtn = document.createElement('button'); skipBtn.type = 'button'; skipBtn.className = 'xx-skip';
    skipBtn.textContent = '跳過 424 秒';
    skipBtn.addEventListener('click', function () { if (unlocked) window.Xiaoxi.reset(); else window.Xiaoxi.unlockNow(); });
    document.body.appendChild(skipBtn);
    optFx = makeOpt('xx-opt fx'); document.body.appendChild(optFx);
    optFlow = makeOpt('xx-opt flow');
    document.body.appendChild(spot); document.body.appendChild(pet); document.body.appendChild(peek); document.body.appendChild(prog);

    spr.addEventListener('pointerdown', onDown);
    spr.addEventListener('pointermove', onMove);
    spr.addEventListener('pointerup', onUp);
    spr.addEventListener('pointercancel', onUp);
    spr.addEventListener('dragstart', function (e) { e.preventDefault(); });
    spr.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    peek.addEventListener('click', onPeekClick);
    spot.addEventListener('click', function () { goHome(); });
  }

  /* ---------- sprites ---------- */
  var loaded = false, loading = false, keep = [];
  function loadSprites() {
    if (loading) return; loading = true;
    var keys = Object.keys(META), left = keys.length;
    keys.forEach(function (k) {
      var im = new Image(); keep.push(im);
      im.onload = im.onerror = function () { if (--left === 0) { loaded = true; refresh(); } };
      im.src = SPR + k + '.webp';
    });
  }
  function bg(el, key, i, sc) {
    sc = sc || S;
    var m = META[key], w = m.w * sc, h = m.h * sc;
    if (el._k !== key || el._s !== sc) {
      el._s = sc;
      el._k = key;
      el.style.backgroundImage = 'url("' + SPR + key + '.webp")';
      el.style.backgroundSize = (w * m.n) + 'px ' + h + 'px';
      el.style.width = w + 'px'; el.style.height = h + 'px';
    }
    if (el._i !== i) { el._i = i; el.style.backgroundPosition = (-i * w) + 'px 0'; }
  }

  /* ---------- page / sidebar ---------- */
  function shell() { return document.getElementById('shell'); }
  function guide() { return document.getElementById('guide'); }
  function isMini() { var s = shell(); return !!(s && s.classList.contains('mini')); }
  function ready() { return !!(shell() && guide()); }
  function openSidebar() { if (isMini()) { var h = document.getElementById('ham'); if (h) h.click(); } }
  function closeSidebar() { if (!isMini()) { var h = document.getElementById('ham'); if (h) h.click(); } }
  function homePos() {
    var g = guide(), r = g ? g.getBoundingClientRect() : { left: 0, width: 220, bottom: innerHeight };
    return { x: r.left + r.width / 2, y: Math.min(innerHeight, r.bottom) - 50 };   /* 底下留給「顯示小希」勾選框 */
  }
  function sideRight() { var g = guide(); return g ? g.getBoundingClientRect().right : 220; }
  function homeFits() { var g = guide(); var h = g ? Math.min(innerHeight, g.getBoundingClientRect().bottom) : innerHeight; return h >= 560; }
  function homeVisible() { return isDesk() && !isMini() && homeFits(); }
  function barTop() { var g = guide(); return g ? g.getBoundingClientRect().top : innerHeight; }
  function groundY() {
    if (!isDesk()) return barTop() - 2;
    var g = guide(); return (g ? Math.min(innerHeight, g.getBoundingClientRect().bottom) : innerHeight) - 10;
  }
  function minX() { return 24; }
  function maxX() { return innerWidth - 24; }
  function onInterview() {
    var h = ''; try { h = decodeURIComponent(location.hash || ''); } catch (e) { h = location.hash || ''; }
    return /^#\/?訪談\/[^\/]+/.test(h) ? h : '';
  }
  /* ---------- 2521 相關頁面：作品頁、標「二十五，二十一」的訪談與周邊 ---------- */
  var TAG_2521 = '二十五，二十一', set2521 = { works: {}, items: {} };
  try {
    fetch('data.json', { cache: 'force-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      if (!d) return;
      (d.works || []).forEach(function (w) { if (w && w.id && String(w.title || '').indexOf(TAG_2521) >= 0) set2521.works[w.id] = 1; });
      (d.items || []).forEach(function (i) {
        if (i && i.id && (i.cat === '訪談' || i.cat === '周邊') && (i.tags || []).indexOf(TAG_2521) >= 0) set2521.items[i.id] = 1;
      });
    }).catch(function () {});
  } catch (e) {}
  function is2521() {
    var h = ''; try { h = decodeURIComponent((location.hash || '').replace(/^#\/?/, '')); } catch (e) { return false; }
    var p = h.split('/');
    if (!p[1]) return false;
    if (p[0] === '作品') return !!set2521.works[p[1]];
    if (p[0] === '訪談' || p[0] === '周邊') return !!set2521.items[p[1]];
    return false;
  }
  function blocked() {
    return !!document.querySelector('#lightbox > *, #modal > *, #fxdlg, .fxdlg');
  }
  function typing(el) {
    if (!el) return false;
    var t = (el.tagName || '').toLowerCase();
    return t === 'input' || t === 'textarea' || t === 'select' || el.isContentEditable;
  }

  /* ---------- state ---------- */
  var where = 'home';          /* 'home' (in the sidebar / peeking) | 'free' | 'hidden'（手機：丟進上方虛線圈後躲起來） */
  var hiddenUntil = 0, peekDragged = false;
  var mode = 'idle';
  /* modes: idle | once | angry | sad | hug | krun | trip | flee | goread | read | runhome | drag | fall | flop */
  var x = 0, y = 0, vx = 0, vy = 0, dir = 1, angle = 0;
  var anim = 'stand', fi = 0, ft = 0, loops = 0, maxLoops = 0, onEnd = null, hold = false;
  var nextAt = 0, targetX = 0, speed = 0, modeEnd = 0, fxAt = 0;
  var mouseX = -1, mouseY = -1, mouseAt = -1e9, activeAt = now();
  var clicks = [];
  var shown = false, peekOn = false, peekType = '';
  var keyL = false, keyR = false, cryRuns = 0;
  var readSec = 0, readFor = '';
  var pend = 0, pendV = 0, swingT = 0;

  function play(key, opts) {
    opts = opts || {};
    anim = key; fi = opts.frame || 0; ft = 0; loops = 0;
    maxLoops = opts.loops || 0; onEnd = opts.onEnd || null; hold = !!opts.hold;
  }
  function toIdle(delay) {
    mode = 'idle'; play('stand'); angle = 0;
    pet.classList.remove('flip');
    nextAt = now() + (delay != null ? delay : rnd(6000, 12000));
    if (keyL || keyR) startKeyRun(keyR && !keyL ? 1 : keyL && !keyR ? -1 : dir);
  }
  function once(key, n, then) {
    mode = 'once'; pet.classList.remove('flip');
    play(key, { loops: n || 1, onEnd: then || function () { afterAction(); } });
  }
  function afterAction() {
    if (where === 'free' && onInterview() && readFor === onInterview()) { startRead(); return; }
    toIdle();
  }

  function refresh() {
    var ok = unlocked && ready() && loaded && !petOff;
    var desk = isDesk();
    placeOpt();
    if (unlocked && ready() && !loaded) loadSprites();
    var wantPet = ok && (where === 'free' || homeVisible());
    var wantPeek = ok && ((where === 'home' && (desk ? isMini() : true)) || (where === 'hidden' && now() >= hiddenUntil));
    var wantSpot = ok && where === 'free' && (homeVisible() || (!desk && mode === 'drag'));
    var type = (desk || where === 'hidden') ? 'left' : 'bottom';

    if (wantPet && !shown && where === 'home') {
      var hp = homePos(); x = hp.x; y = hp.y;
      once('wave', 1);
    }
    if (wantPeek && (!peekOn || peekType !== type)) {
      peekType = type;
      peek.className = 'xx-peek on ' + type;
      if (type === 'left') { bg(head, 'peekhead', 0); head.style.visibility = 'hidden'; }
      else { bg(head, 'stand', 0); head.style.left = ''; head.style.height = (META.stand.h * S) + 'px'; head.style.visibility = ''; }
      peekPhase = 'wait'; peekAt = now() + (peekOn ? 300 : 500); peekF = -1;
      setPeek(false, true);
    }
    shown = wantPet; peekOn = wantPeek;
    placeProg();
    pet.classList.toggle('on', wantPet);
    if (!wantPeek) peek.classList.remove('on');
    spot.classList.toggle('on', wantSpot);
  }

  /* ---------- peek (左邊探頭 / 下方冒頭) ---------- */
  var peekPhase = 'wait', peekAt = 0;
  function setPeek(showIt, instant) {
    var m = META.stand, w = m.w * S, h = m.h * S;
    if (instant) { head.style.transition = 'none'; }
    if (peekType === 'left') {
      /* 左邊探頭：直接播原本的動畫格 */
      head.style.marginLeft = '0'; head.style.transform = 'none';
    } else {
      head.style.marginLeft = (-w / 2) + 'px';
      head.style.transform = showIt ? 'translateY(2px)' : 'translateY(' + (h * 0.6) + 'px)';
    }
    peek.classList.toggle('out', !showIt);
    if (instant) { void head.offsetWidth; head.style.transition = ''; }
    void h;
  }
  function placePeek() {
    var w = META.stand.w * S, h = META.stand.h * S;
    if (peekType === 'left') {
      var ph = META.peekhead;
      peek.style.width = (Math.max.apply(null, ph.offs) * ph.g * S + 4) + 'px'; peek.style.height = (ph.h * S) + 'px'; head.style.top = '0';
    } else {
      peek.style.width = (w * 1.3) + 'px'; peek.style.height = (h * 0.55) + 'px'; head.style.top = '0';
    }
    if (peekType === 'left') {
      /* 電腦：從側欄邊緣探頭（像躲在側欄後面）；手機：從螢幕最左邊探頭 */
      var gl = 0;
      if (isDesk()) { var g = guide(); if (g) gl = Math.max(0, g.getBoundingClientRect().right); }
      peek.style.top = ''; peek.style.left = gl + 'px';
      peek.style.bottom = (isDesk() ? 50 : innerHeight - barTop() + 36) + 'px';
    } else {
      peek.style.left = '14px';
      peek.style.bottom = (innerHeight - barTop()) + 'px';
    }
  }
  var peekHover = false, peekF = -1, peekFt = 0;
  /* 左邊探頭：用原本的 PNG（傾斜 56°），照原本 GIF 每一格的位置滑出來、停 1.4 秒、縮回去 */
  function peekLeftAt(f) {
    var ph = META.peekhead;
    head.style.left = ((ph.offs[f] * ph.g - ph.w) * S) + 'px';
  }
  function stepPeek(t, dt) {
    placePeek();
    if (peekType === 'left') {
      var pm = META.peekhead;
      if (peekPhase === 'wait') {
        if (t < peekAt) return;
        peekPhase = 'play'; peekF = 0; peekFt = 0;
        bg(head, 'peekhead', 0); peekLeftAt(0); head.style.visibility = '';
        return;
      }
      peekFt += dt;
      while (peekFt >= pm.pd[peekF]) {
        if (peekHover && pm.pd[peekF] > 500) { peekFt = 0; break; }   /* 滑鼠停在她身上就先不縮回去 */
        peekFt -= pm.pd[peekF]; peekF++;
        if (peekF >= pm.offs.length) { peekF = -1; head.style.visibility = 'hidden'; peekPhase = 'wait'; peekAt = t + rnd(1800, 3500); return; }
      }
      peekLeftAt(peekF);
      return;
    }
    if (t < peekAt) return;
    if (peekPhase === 'wait') { setPeek(true); peekPhase = 'in'; peekAt = t + rnd(5000, 8000); }
    else if (peekPhase === 'in') {
      if (peekHover) { peekAt = t + 1500; return; }
      setPeek(false); peekPhase = 'wait'; peekAt = t + rnd(1800, 3500);
    }
  }
  function onPeekClick() {
    if (peekDragged) { peekDragged = false; return; }
    if (isDesk()) { openSidebar(); return; }
    if (where === 'hidden') return;   /* 手機躲起來後要用拖的才會出來 */
    /* phone: she hops out onto the page */
    var r = peek.getBoundingClientRect();
    where = 'free'; x = clamp(r.left + r.width / 2, minX(), maxX()); y = groundY();
    peek.classList.remove('on'); peekOn = false;
    refresh(); once('wave', 1);
  }

  /* ---------- timer: 424 秒 ---------- */
  setInterval(function () { placeSkip(); placeMobileProg(); placeOpt(); }, 400);
  setInterval(function () {
    if (unlocked) return;
    if (document.visibilityState && document.visibilityState !== 'visible') return;
    seconds++;
    lsSet(K_T, String(seconds));
    if (seconds >= UNLOCK_SEC) doUnlock();
    placeProg();
  }, 1000);

  /* ---------- 側欄進度條 0 / 424 ---------- */
  /* 「顯示小希」勾選框：電腦在側欄底部，手機在主頁歡迎文字和照片中間；解鎖後才出現 */
  function makeOpt(cls) {
    var l = document.createElement('label'); l.className = cls;
    l.innerHTML = '<input type="checkbox">';   /* 只有框，不顯示文字 */
    var cb = l.firstChild;
    cb.addEventListener('change', function () {
      petOff = !cb.checked;
      if (petOff) lsSet(K_OFF, '1'); else lsDel(K_OFF);
      if (petOff && down) down = null;
      placeOpt(); refresh();
    });
    return l;
  }
  function optLabel() { return lsGet('actor-hub-lang') === 'en' ? 'Show pet' : '顯示寵物'; }
  function optShownDesk() { return unlocked && isDesk() && !isMini() && homeFits(); }
  function placeOpt() {
    if (!optFx) return;
    [optFx, optFlow].forEach(function (o) { o.firstChild.checked = !petOff; o.title = optLabel(); o.firstChild.setAttribute('aria-label', optLabel()); });
    var g = guide();
    if (optShownDesk() && g) {
      var r = g.getBoundingClientRect();
      optFx.classList.add('on');
      optFx.style.left = (r.left + 24) + 'px';
      optFx.style.bottom = (innerHeight - Math.min(innerHeight, r.bottom) + 16) + 'px';
    } else optFx.classList.remove('on');
    var about = document.querySelector('#view > section.about');
    var profile = document.querySelector('#view > section.profile');
    if (unlocked && !isDesk() && about && profile) {
      optFlow.classList.add('on');
      if (about.nextSibling !== optFlow) about.parentNode.insertBefore(optFlow, about.nextSibling);
    } else if (optFlow.parentNode) optFlow.parentNode.removeChild(optFlow);
  }

  /* 編輯模式（網站右上角按了「編輯」）才出現「跳過 424 秒」 */
  function placeSkip() {
    if (!skipBtn) return;
    var editing = !!document.querySelector('[data-act="toggleEdit"][aria-pressed="true"]');
    var g = guide();
    if (!editing || !g) { skipBtn.classList.remove('on'); return; }
    skipBtn.classList.add('on');
    /* 已經解鎖的話，按鈕變成「重置」，方便自己重新測試 */
    var label = unlocked ? '重置 424 秒' : '跳過 424 秒', shortLabel = unlocked ? '重置' : '跳過';
    var r = g.getBoundingClientRect();
    if (isDesk()) {
      var bottom = Math.min(innerHeight, r.bottom);
      skipBtn.style.top = ''; skipBtn.style.right = '';
      skipBtn.style.left = (r.left + (isMini() ? 4 : 24)) + 'px';
      skipBtn.style.bottom = (innerHeight - bottom + (isMini() ? 20 : 56)) + 'px';
      skipBtn.style.maxWidth = (r.width - (isMini() ? 8 : 48)) + 'px';
      skipBtn.style.padding = isMini() ? '0 6px' : '';
      skipBtn.textContent = isMini() ? shortLabel : label;
      if (unlocked && !isMini()) {
        /* 解鎖後側欄底部有小希和勾選框：「重置」放在勾選框那一行的右邊 */
        skipBtn.textContent = shortLabel; skipBtn.style.padding = '0 10px';
        skipBtn.style.left = (r.right - 24 - skipBtn.offsetWidth) + 'px';
        skipBtn.style.bottom = (innerHeight - bottom + 10) + 'px';
      }
    } else {
      skipBtn.style.left = ''; skipBtn.style.right = '12px'; skipBtn.style.maxWidth = '';
      skipBtn.style.bottom = (innerHeight - r.top + 10) + 'px'; skipBtn.style.padding = '';
      skipBtn.textContent = label;
    }
  }
  /* 手機：進度條放在主頁「歡迎」那段文字和金泰梨照片中間 */
  var mprog = null;
  function placeMobileProg() {
    var about = document.querySelector('#view > section.about');
    var profile = document.querySelector('#view > section.profile');
    if (unlocked || isDesk() || !about || !profile) { if (mprog && mprog.parentNode) mprog.parentNode.removeChild(mprog); return; }
    if (!mprog) {
      mprog = document.createElement('div'); mprog.className = 'xx-mprog'; mprog.setAttribute('aria-hidden', 'true');
      mprog.innerHTML = '<span class="xx-pn"></span><span class="xx-pt"><span class="xx-pf"></span></span>';
    }
    if (about.nextSibling !== mprog) about.parentNode.insertBefore(mprog, about.nextSibling);
    mprog.firstChild.textContent = seconds + ' / ' + UNLOCK_SEC;
    mprog.querySelector('.xx-pf').style.width = Math.min(100, seconds / UNLOCK_SEC * 100) + '%';
  }
  function placeProg() {
    placeSkip();
    placeMobileProg();
    if (!prog) return;
    var g = guide();
    if (unlocked || !g) { prog.classList.remove('on'); return; }
    var r = g.getBoundingClientRect(), desk = isDesk();
    var bottom = Math.min(innerHeight, r.bottom);
    if (desk && bottom - r.top < 480) { prog.classList.remove('on'); return; }
    var mini = desk && isMini();
    if (mini || !desk) { prog.classList.remove('on'); return; }   /* 側欄縮起時、手機都不顯示（手機在主頁內文裡） */
    prog.className = 'xx-prog on' + (desk ? (mini ? ' xx-mini' : '') : ' line');
    if (desk) {
      var pad = mini ? 12 : 24;
      prog.style.left = (r.left + pad) + 'px'; prog.style.width = (r.width - pad * 2) + 'px';
      prog.style.top = ''; prog.style.bottom = (innerHeight - bottom + 20) + 'px';
    } else {
      prog.style.left = '0'; prog.style.width = '100%';
      prog.style.bottom = ''; prog.style.top = (r.top - 1) + 'px';
    }
    prog.firstChild.textContent = mini ? seconds + '/' + UNLOCK_SEC : seconds + ' / ' + UNLOCK_SEC;
    prog.querySelector('.xx-pf').style.width = Math.min(100, seconds / UNLOCK_SEC * 100) + '%';
  }

  function doUnlock() {
    if (unlocked) return;
    unlocked = true; lsSet(K_U, '1');
    where = 'home';
    if (!ready()) return;
    loadSprites();
    if (isDesk() && !isMini()) closeSidebar();
    refresh();
  }

  /* ---------- reading interviews ---------- */
  setInterval(function () {
    var h = onInterview();
    if (!h) {
      readSec = 0; readFor = '';
      if (mode === 'read' || mode === 'goread') toIdle();
      return;
    }
    readSec++;
    if (is2521()) return;   /* 2521 的訪談不去看漫畫（之後換成跟高宥琳抱抱） */
    if (readSec < READ_AFTER || readFor === h) return;
    if (!unlocked || !loaded || !ready()) return;
    if (!(shown || peekOn)) return;
    if (['idle', 'sad', 'hug'].indexOf(mode) < 0) return;
    readFor = h;
    if (where === 'home') {
      if (peekOn) {
        var r = peek.getBoundingClientRect();
        x = peekType === 'left' ? minX() : clamp(r.left + r.width / 2, minX(), maxX());
        peek.classList.remove('on'); peekOn = false;
      }
      where = 'free';
    }
    y = groundY();
    refresh();
    startRead();
  }, 1000);
  function readX() {
    var w = META.comic.w * S;
    if (innerWidth >= 600) return innerWidth - w * 1.4 - w / 2;
    return maxX() - 30;
  }
  function startRead() {
    var cx = readX();
    if (Math.abs(x - cx) < 10) { mode = 'read'; play('comic'); pet.classList.remove('flip'); return; }
    run('goread', 'dash', cx > x ? 1 : -1, 230); targetX = cx;
  }

  /* ---------- keyboard: ← → run, space while running = trip ---------- */
  addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== ' ' && e.key !== 'Spacebar') return;
    if (!shown || !loaded || typing(e.target) || blocked() || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === ' ' || e.key === 'Spacebar') {
      if (mode === 'krun') { e.preventDefault(); trip(); }
      return;
    }
    e.preventDefault();
    var d = e.key === 'ArrowRight' ? 1 : -1;
    if (d > 0) keyR = true; else keyL = true;
    if (['drag', 'fall', 'land', 'flop', 'trip', 'flee', 'angry', 'gohug'].indexOf(mode) >= 0) return;
    if (mode === 'krun' && dir === d) return;
    startKeyRun(d);
  });
  addEventListener('keyup', function (e) {
    if (e.key === 'ArrowRight') keyR = false;
    else if (e.key === 'ArrowLeft') keyL = false;
    else return;
    if (mode !== 'krun') return;
    if (keyR || keyL) startKeyRun(keyR ? 1 : -1);
    else if (anim === 'duoCarry' && yu.state === 'carried') putDown();
    else if (anim === 'cry' && is2521()) cryStand();
    else toIdle();
  });
  /* 2521：哭著跑停下來時維持哭著跑的姿勢，只是不動 */
  function cryStand() { mode = 'crystand'; hold = true; fxAt = now() + 300; }
  addEventListener('blur', function () { keyL = keyR = false; if (mode === 'krun') toIdle(); });

  function startKeyRun(d) {
    if (mode === 'duo') { startCarry(d); return; }
    if (mode === 'krun' && anim === 'duoCarry') { run('krun', 'duoCarry', d, 200); return; }
    if (where === 'home') { where = 'free'; y = groundY(); refresh(); }
    var crying = (mode === 'krun' || mode === 'crystand') ? anim === 'cry' : cryRuns > 0;
    if (mode !== 'krun' && mode !== 'crystand' && cryRuns > 0) cryRuns--;
    hold = false;
    run('krun', crying ? 'cry' : 'dash', d, 230);
  }
  function run(m, key, d, sp) {
    mode = m; dir = d; speed = sp;
    if (anim !== key) play(key);
    pet.classList.toggle('flip', d < 0);
  }
  function trip() {
    if (anim === 'duoCarry' && yu.state === 'carried') { launchYu(dir * 420); yu.vy = -480; play('dash', { frame: 2 }); }
    mode = 'trip'; vx = dir * speed; hold = true; modeEnd = now() + 340;
  }

  /* ---------- pointer ---------- */
  var down = null;
  function onDown(e) {
    if (e.button && e.button !== 0) return;
    e.preventDefault();
    try { spr.setPointerCapture(e.pointerId); } catch (er) {}
    down = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: e.clientX - x, oy: e.clientY - y, moved: false, lx: e.clientX, lt: now(), vx: 0, pvx: 0 };
    /* 兩人在一起時：按到誰就拎誰 */
    if (mode === 'duo') {
      var leftIsXi = !(duo && duo.flip);
      down.pick = (e.clientX < x) === leftIsXi ? 'xi' : 'yu';
    } else if (anim === 'duoCarry' && yu.state === 'carried') {
      down.pick = (e.clientY < y - META.duoCarry.h * S * 0.52) ? 'yu' : 'xi';
    }
    activity();
  }
  function onMove(e) {
    if (!down || e.pointerId !== down.id) return;
    if (down.pick === 'yu') {
      if (!down.moved && Math.hypot(e.clientX - down.sx, e.clientY - down.sy) > 6) { down.moved = true; yuStartDrag(e, down); }
      if (down.moved) yuDragMove(e, down);
      return;
    }
    if (!down.moved && Math.hypot(e.clientX - down.sx, e.clientY - down.sy) > 6) {
      down.moved = true;
      if (down.pick === 'xi' && mode === 'duo') { separate('xi'); down.ox = e.clientX - x; down.oy = e.clientY - y; }
      else if (down.pick === 'xi' && anim === 'duoCarry') { launchYu(0); }
      if (down.peek) {
        /* 從探頭的地方把她拖出來 */
        peekDragged = true;
        var hh = META.dangle.h * S;
        down.ox = 0; down.oy = -hh * 0.82;
        x = clamp(e.clientX, minX(), maxX()); y = e.clientY + hh * 0.82;
        peek.classList.remove('on'); peekOn = false;
      }
      startDrag();
    }
    if (down.moved) {
      var t = now(), dt = Math.max(1, t - down.lt);
      down.vx = down.vx * 0.6 + ((e.clientX - down.lx) / dt * 1000) * 0.4;
      down.lx = e.clientX; down.lt = t;
      x = clamp(e.clientX - down.ox, minX(), maxX());
      y = clamp(e.clientY - down.oy, 60, groundY());
    }
  }
  function onUp(e) {
    if (!down || e.pointerId !== down.id) return;
    var d = down; down = null;
    down2x = e.clientX;
    if (d.pick === 'yu') { if (d.moved) yuDrop(d); return; }
    if (d.peek && !d.moved) return;
    if (d.moved) { endDrag(e.type === 'pointercancel' ? 0 : d.vx, e.clientY); refresh(); }
    else onClick();
  }
  function startDrag() {
    where = 'free'; mode = 'drag'; play('dangle', { frame: 2, hold: true }); angle = 0;
    pend = 0; pendV = 0; swingT = 0;
    pet.classList.add('drag'); pet.classList.remove('flip');
    refresh();
  }
  var fallHome = false;
  function endDrag(throwVx, py) {
    pet.classList.remove('drag');
    vx = clamp(throwVx * 0.5, -700, 700); vy = 0; dir = vx >= 0 ? 1 : -1;
    if (yu.state === 'stand' && Math.abs(yu.x - x) < dropDist()) vx = 0;   /* 丟在宥琳旁邊就直直落下 */
    if (homeVisible() && x < sideRight()) { fallHome = true; vx = 0; startFall(); return; }
    if (!isDesk()) {
      var tp = topSpot(), px = down2x;
      if (Math.hypot(px - tp.x, py - tp.y) < 60) { hideAway(); return; }
      if (py >= barTop() - 4) { backToPeek(); return; }
    }
    fallHome = false;
    if (groundY() - y < 30 && Math.abs(vx) < 120) { y = groundY(); landNow(false); return; }
    startFall();
  }
  var down2x = 0;
  function topSpot() {
    var g = 0; try { g = parseFloat(getComputedStyle(document.documentElement).paddingTop) || 0; } catch (e) {}
    return { x: innerWidth / 2, y: g + 44 };
  }
  function hideAway() {
    where = 'hidden'; mode = 'idle'; angle = 0; pet.classList.remove('flip', 'drag');
    hiddenUntil = now() + 3000;
    refresh();
    setTimeout(refresh, 3050);
  }
  function backToPeek() {
    where = 'home'; mode = 'idle'; angle = 0; pet.classList.remove('flip');
    refresh();
  }

  function onClick() {
    if (mode === 'duo' || mode === 'gohug' || anim === 'duoCarry') return;
    var t = now();
    clicks = clicks.filter(function (c) { return t - c < 2500; }); clicks.push(t);
    if (clicks.length >= 5) {
      clicks = [];
      mode = 'angry'; play('angry'); modeEnd = t + 2400; pet.classList.remove('flip'); angle = 0;
      return;
    }
    if (['angry', 'fall', 'land', 'flop', 'trip', 'runhome', 'flee'].indexOf(mode) >= 0) return;
    if (where === 'free' && (mode === 'krun' || mode === 'goread')) {
      keyL = keyR = false;
      run('flee', 'cry', -dir, 280);
      targetX = clamp(x + dir * 300, minX(), maxX());
      return;
    }
    once('wave', 1);
  }

  function goHome() {
    if (where !== 'free' || mode === 'drag' || !homeVisible()) return;
    if (mode === 'duo') separate('xi');
    if (anim === 'duoCarry') { launchYu(0); }
    var hp = homePos();
    if (Math.abs(x - hp.x) < 8) { arriveHome(); return; }
    y = groundY();
    run('runhome', 'dash', hp.x > x ? 1 : -1, 240); targetX = hp.x;
  }
  function arriveHome() {
    if (!homeVisible()) { toIdle(); return; }
    where = 'home'; angle = 0; pet.classList.remove('flip');
    var hp = homePos(); x = hp.x; y = hp.y;
    once('wave', 1);
    refresh();
  }

  /* ---------- activity / mouse ---------- */
  function activity() {
    activeAt = now();
    if ((mode === 'hug' || mode === 'sad') && !down) toIdle();
  }
  addEventListener('pointermove', function (e) { mouseX = e.clientX; mouseY = e.clientY; mouseAt = now(); activity(); }, { passive: true });
  addEventListener('keydown', activity, { passive: true });
  addEventListener('scroll', activity, { passive: true });
  addEventListener('pointerdown', activity, { passive: true });
  addEventListener('touchstart', activity, { passive: true });

  function lookFrame(hx, hy) {
    var a = Math.atan2(mouseX - hx, -(mouseY - hy)) * 180 / Math.PI;
    if (a < 0) a += 360;
    return Math.round(a / 22.5) % 16;
  }

  /* ---------- effects ---------- */
  function dust(px, py, dx) {
    var d = document.createElement('div'); d.className = 'xx-fx';
    var s = rnd(7, 12); d.style.width = s + 'px'; d.style.height = s + 'px';
    d.style.left = px + 'px'; d.style.top = py + 'px'; d.style.setProperty('--dx', (dx || 0) + 'px');
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 600);
  }
  /* 眼淚：從眼睛（臉的前面）冒出，水平往後飛一長串，跟原本 GIF 一樣 */
  function tear(px, py, dx) {
    var d = document.createElement('div'); d.className = 'xx-tear';
    var sz = rnd(3, 7);
    d.style.width = sz + 'px'; d.style.height = sz + 'px';
    if (Math.random() < 0.35) d.style.background = '#c8ebfb';
    d.style.left = px + 'px'; d.style.top = (py + rnd(-4, 4)) + 'px';
    d.style.setProperty('--dx', dx + 'px'); d.style.setProperty('--dy', rnd(1, 7) + 'px');
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 600);
  }
  function tearFromEyes() {
    var m = META.cry, w = m.w * S, h = m.h * S;
    tear(x + dir * w * 0.22, y - h * 0.62, -dir * rnd(90, 140));
  }
  /* 飛起再降落：放手 → 飛起 → 雙手上揚往下掉 → 雙腳落地 → 站穩 */
  function startFall() {
    mode = 'fall'; angle = 0; pet.classList.remove('flip');
    play('up', { hold: true }); modeEnd = now() + 90;
  }
  function landNow(home) {
    pet.classList.remove('squash'); void pet.offsetWidth; pet.classList.add('squash');
    dust(x - 16, y - 3, -10); dust(x + 16, y - 3, 10); dust(x, y - 2, 0);
    if (home) { where = 'home'; refresh(); }
    mode = 'land'; play('land', { hold: true }); modeEnd = now() + 200;
  }
  function flopNow(t, faceDir) {
    angle = 0; vx = 0; mode = 'flop'; play('flop'); modeEnd = t + 1400;
    pet.classList.toggle('flip', faceDir < 0);
    pet.classList.remove('squash'); void pet.offsetWidth; pet.classList.add('squash');
    for (var i = 0; i < 4; i++) dust(x + rnd(-40, 40), y - 3, rnd(-14, 14));
  }

  /* ---------- 主頁按愛心 → 希度頭上冒愛心 ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-act="heart"]') : null;
    if (b) heartPop();
  }, true);
  function heartPop() {
    if (!unlocked || !loaded) return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var ax, ay;
    if (shown) {
      ax = x; ay = y - (parseFloat(pet.style.height) || META.stand.h * S) + 4;
    } else if (peekOn) {
      var r = peek.getBoundingClientRect();
      if (peekType === 'left' && head.style.visibility === 'hidden') return;
      ax = peekType === 'left' ? r.left + r.width * 0.45 : r.left + r.width / 2;
      ay = r.top + 2;
    } else return;
    var n = 1 + (Math.random() < 0.35 ? 1 : 0);
    for (var i = 0; i < n; i++) (function (k) {
      setTimeout(function () {
        var h = document.createElement('span'); h.className = 'xx-heart'; h.textContent = '❤';
        h.style.left = (ax + rnd(-12, 12)) + 'px'; h.style.top = (ay - 6) + 'px';
        h.style.fontSize = rnd(16, 22) + 'px';
        h.style.setProperty('--dx', rnd(-14, 14) + 'px'); h.style.setProperty('--rt', rnd(-16, 16) + 'deg');
        h.addEventListener('animationend', function () { h.remove(); });
        document.body.appendChild(h);
      }, k * 160);
    })(i);
  }

  /* ---------- behaviour when standing ---------- */
  function decide() {
    var r = Math.random();
    var yuHere = in2521 && yu.state !== 'off';   /* 有高宥琳的時候不看漫畫（分開也一樣） */
    if (r < 0.3) once('check', 1);
    else if (r < 0.5 && !yuHere) once('comic', 1);
    else toIdle();
  }

  var last = now();
  function frame() {
    requestAnimationFrame(frame);
    var t = now(), dt = Math.min(50, t - last); last = t;
    if (!ready()) return;

    if (peekOn) stepPeek(t, dt);
    yuStep(t, dt);
    if (!shown) return;

    if (spot.classList.contains('on')) {
      if (isDesk()) { var sp = homePos(); spot.style.left = sp.x + 'px'; spot.style.top = (sp.y - 2) + 'px'; }
      else { var tp = topSpot(); spot.style.left = tp.x + 'px'; spot.style.top = tp.y + 'px'; }
    }

    var m = META[anim];
    if (!hold && (m.n > 1 || maxLoops)) {
      ft += dt;
      while (ft >= m.d[fi]) {
        ft -= m.d[fi]; fi++;
        if (fi >= m.n) {
          fi = 0; loops++;
          if (maxLoops && loops >= maxLoops) { fi = m.n - 1; var cb = onEnd; onEnd = null; maxLoops = 0; if (cb) cb(); break; }
        }
      }
    }

    var gy = groundY();
    if (where === 'home' && mode !== 'drag' && mode !== 'fall') { var hp = homePos(); x = hp.x; y = hp.y; }

    switch (mode) {
      case 'idle':
        if (where === 'free') y = gy;
        if (t >= nextAt) decide();
        if (t - activeAt > MOPE_MS) {
          mode = 'sad'; play('sad', { loops: 2, onEnd: function () { mode = 'hug'; play('hug'); } });
        }
        break;
      case 'once': case 'angry': case 'read': case 'sad': case 'hug':
        if (where === 'free') y = gy;
        if (mode === 'angry' && t >= modeEnd) toIdle();
        break;
      case 'duo':
        y = gy;
        break;
      case 'krun': case 'flee': case 'goread': case 'runhome': case 'gohug': {
        y = gy;
        if (mode === 'runhome') targetX = homePos().x;
        x += speed * dt / 1000 * dir;
        if (t >= fxAt) {
          var crying = anim === 'cry';
          fxAt = t + (crying ? 60 : 160);
          if (crying) tearFromEyes();
          else dust(x - dir * 18, y - 4, -dir * 10);
        }
        var hitWall = x <= minX() || x >= maxX();
        x = clamp(x, minX(), maxX());
        if (mode === 'krun') { if (hitWall) { play(anim, { frame: 0, hold: true }); } else if (hold) { hold = false; } break; }
        if ((dir > 0 && x >= targetX) || (dir < 0 && x <= targetX) || hitWall) {
          if (mode === 'runhome') { arriveHome(); break; }
          if (mode === 'goread') { mode = 'read'; play('comic'); pet.classList.remove('flip'); break; }
          if (mode === 'gohug') { duoStart('duoHug', meetX(), false); break; }
          if (mode === 'flee' && is2521()) { cryStand(); break; }   /* 2521：跑完停下來維持哭著跑的姿勢 */
          once('sad', 1);
        }
        break;
      }
      case 'crystand':
        y = gy;
        if (!is2521()) { toIdle(); break; }
        if (t >= fxAt) { fxAt = t + 60; tearFromEyes(); }   /* 眼淚跟跑步時一樣往旁邊飛 */
        break;
      case 'trip': {
        y = gy;
        x = clamp(x + vx * dt / 1000, minX(), maxX()); vx *= Math.pow(0.05, dt / 1000);
        angle += (dir * 75 - angle) * Math.min(1, dt / 120);
        if (t >= modeEnd) { cryRuns = 5; flopNow(t, dir); }
        break;
      }
      case 'drag': {
        /* keeps swinging while held; moving her pushes the legs the other way */
        swingT += dt;
        var base = Math.sin(swingT / 2400 * Math.PI * 2);
        var push = down ? clamp(-down.vx / 700, -1, 1) : 0;
        if (down) down.vx *= Math.pow(0.02, dt / 1000);
        pend += ((base * (1 - Math.abs(push) * 0.6) + push * 1.2) - pend) * Math.min(1, dt / 90);
        fi = clamp(Math.round(2 + pend * 2), 0, 4);
        break;
      }
      case 'fall': {
        var floor = fallHome ? homePos().y : gy;
        vy += 2600 * dt / 1000; y += vy * dt / 1000;
        x += vx * dt / 1000; vx *= Math.pow(0.2, dt / 1000);
        if (x < minX() || x > maxX()) { vx = -vx * 0.5; x = clamp(x, minX(), maxX()); }
        if (anim === 'up' && t >= modeEnd) play('arms', { hold: true });
        if (y >= floor) {
          y = floor;
          landNow(fallHome && homeVisible());
        }
        break;
      }
      case 'land':
        if (where === 'free') y = gy;
        if (t >= modeEnd) {
          if (anim === 'land') { play('settle', { hold: true }); modeEnd = t + 480; }
          else if (where === 'home') { once('wave', 1); }
          else if (yu.state === 'stand' && Math.abs(x - yu.x) < dropDist()) { toIdle(1500); join(); }
          else toIdle(1500);
        }
        break;
      case 'flop':
        if (t >= modeEnd) {
          if (in2521 && yu.state !== 'off') {
            /* 有高宥琳的時候：跌倒之後直接哭著跑掉（往離宥琳遠的方向） */
            var away = (yu.state === 'stand' || yu.state === 'land' || yu.state === 'fall') ? (x < yu.x ? -1 : 1) : dir;
            if ((away < 0 && x - minX() < 120) || (away > 0 && maxX() - x < 120)) away = -away;
            pet.classList.remove('flip'); angle = 0;
            run('flee', 'cry', away, 280);
            targetX = clamp(x + away * 300, minX(), maxX());
          } else toIdle();
        }
        break;
    }

    /* look at the cursor while standing still */
    var key = anim, idx = fi, px = x;
    if (mode === 'idle' && anim === 'stand' && t - mouseAt < 1500 && mouseX >= 0) {
      key = 'look'; idx = lookFrame(x, y - META.look.h * S * 0.78);
    }
    if (mode === 'duo') {
      /* 在一起時滑鼠一動，兩個人各自轉頭看游標；停下來就抱回去或拉回手 */
      var lookNow = t - mouseAt < 1500 && mouseX >= 0 && t - duo.since > 3000;
      pet.classList.toggle('flip', !lookNow && duo.flip);
      pet.classList.toggle('breath', !lookNow && !!duo.still);
      if (lookNow) {
        var o = duoOff();
        px = x + o.xi; key = 'look'; idx = lookFrame(px, y - META.look.h * S * 0.78);
        yuRender(true, 'yLook', lookFrame(x + o.yu, y - META.yLook.h * S * 0.78));
        yuEl.style.transform = 'translate(' + (x + o.yu - META.yLook.w * S / 2) + 'px,' + (y - META.yLook.h * S) + 'px)';
      } else yuRender(false);
    } else if (yu.state === 'duo' || yu.state === 'carried') yuRender(false);
    if (mode !== 'duo') pet.classList.toggle('breath', key === 'stand');

    bg(spr, key, idx);
    var km = META[key], w = km.w * S, h = km.h * S;
    pet.style.width = w + 'px'; pet.style.height = h + 'px';
    pet.style.transform = 'translate(' + (px - w / 2) + 'px,' + (y - h) + 'px)';
    rot.style.transform = angle ? 'rotate(' + angle.toFixed(1) + 'deg)' : '';
  }


  /* =====================================================================
     高宥琳（2521 頁面）
     進入 2521 頁面 → 宥琳從右邊探頭 → 希度脫離控制自己跑到右下角 → 抱抱
     兩人在一起時，抱抱或手拉手就是待機圖；滑鼠一動兩人各自轉頭看游標
     在一起時按 ← → → 希度把宥琳扛在頭上跑；放開就放下來手拉手
     扛著跑按空白鍵 → 希度跌趴（之後五次邊跑邊哭），宥琳飛出去降落
     兩人可以各自被拎走；之後再碰到：希度在哭就抱抱，沒哭就拉手
     宥琳只能用拎的；離開 2521 頁面時宥琳直接消失
     ===================================================================== */
  var yu = { state: 'off', x: 0, y: 0, vx: 0, vy: 0, anim: 'yStand', fi: 0, end: 0, pend: 0, swingT: 0 };
  var duo = null;            /* { kind: 'duoHug' | 'duoHand', flip: bool } — 在一起時 x 是兩人的中心 */
  var in2521 = false, meetPending = false;
  var yuEl, yuSpr, yPeekEl, yPeekHead, yPeekPhase = 'wait', yPeekAt = 0, yPeekF = -1, yPeekFt = 0;
  function yuMake() {
    yuEl = document.createElement('div'); yuEl.className = 'xx-pet'; yuEl.setAttribute('aria-hidden', 'true');
    var yr = document.createElement('div'); yr.className = 'xx-rot';
    var yb = document.createElement('div'); yb.className = 'xx-br';
    yuSpr = document.createElement('div'); yuSpr.className = 'xx-spr';
    yb.appendChild(yuSpr); yr.appendChild(yb); yuEl.appendChild(yr);
    yPeekEl = document.createElement('div'); yPeekEl.className = 'xx-peek on'; yPeekEl.style.display = 'none';
    yPeekEl.style.zIndex = '35'; yPeekEl.style.right = '0'; yPeekEl.style.cursor = 'default';
    yPeekHead = document.createElement('div'); yPeekHead.className = 'xx-head'; yPeekHead.style.top = '0'; yPeekHead.style.transition = 'none';
    yPeekEl.appendChild(yPeekHead);
    document.body.appendChild(yuEl); document.body.appendChild(yPeekEl);
    yuSpr.addEventListener('pointerdown', yuDown);
    yuSpr.addEventListener('pointermove', function (e) { if (down && down.pick === 'yu' && e.pointerId === down.id) onMove(e); });
    yuSpr.addEventListener('pointerup', function (e) { if (down && down.pick === 'yu' && e.pointerId === down.id) onUp(e); });
    yuSpr.addEventListener('pointercancel', function (e) { if (down && down.pick === 'yu' && e.pointerId === down.id) onUp(e); });
    yuSpr.addEventListener('dragstart', function (e) { e.preventDefault(); });
    yuSpr.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  function yuW(k) { return META[k].w * S; }
  function yuH(k) { return META[k].h * S; }
  function duoOff() {
    var m = META[duo ? duo.kind : 'duoHand'], f = duo && duo.flip ? -1 : 1;
    return { xi: m.offL * S * f, yu: m.offR * S * f };
  }
  function touchDist() { return (META.stand.w * S + META.yStand.w * S) * 0.36; }
  function dropDist() { return (META.stand.w * S + META.yStand.w * S) * 0.7; }   /* 丟過去落在旁邊也算碰到 */
  function xiCrying() { return anim === 'cry' || mode === 'crystand' || mode === 'flee'; }
  function xiCanMeet() {
    return where === 'free' && ['idle', 'once', 'krun', 'flee', 'crystand', 'sad', 'hug', 'land', 'angry'].indexOf(mode) >= 0;
  }
  function yuPlay(k) { yu.anim = k; yu.fi = 0; }

  /* --- 進入 / 離開 2521 頁面 --- */
  function enter2521() {
    in2521 = true; meetPending = true;
    yu.state = 'peek'; yPeekPhase = 'wait'; yPeekAt = now() + 400; yPeekF = -1;
  }
  function leave2521() {
    in2521 = false; meetPending = false;
    if (down && down.pick === 'yu') { down = null; }
    if (mode === 'duo') { x += duoOff().xi; duo = null; toIdle(); }
    else if (anim === 'duoCarry') { duo = null; if (mode === 'krun') play('dash'); else toIdle(); }
    else if (mode === 'gohug') toIdle();
    duo = null; yu.state = 'off';
  }

  /* --- 希度自己跑過去抱抱 --- */
  function meetX() {
    var W = META.duoHug.w * S, gap = innerWidth >= 600 ? META.stand.w * S * 1.4 : 12;
    return innerWidth - gap - W / 2;
  }
  function startGoHug() {
    meetPending = false; keyL = keyR = false;
    var tx = meetX() + META.duoHug.offL * S;
    y = groundY();
    if (Math.abs(x - tx) < 6) { duoStart('duoHug', meetX(), false); return; }
    run('gohug', xiCrying() ? 'cry' : 'dash', tx > x ? 1 : -1, 230); targetX = tx;
  }

  /* --- 在一起 / 分開 --- */
  function duoStart(kind, cx, flip) {
    var W = META[kind].w * S;
    duo = { kind: kind, flip: !!flip, since: now() };   /* 先抱滿 3 秒才會轉頭 */
    x = clamp(cx, W / 2 + 4, innerWidth - W / 2 - 4); y = groundY();
    where = 'free'; mode = 'duo'; angle = 0; hold = false;
    if (kind === 'duoHug' && onInterview()) play(kind, { loops: 1, onEnd: function () { hold = true; duo && (duo.still = true); } });   /* 看訪談：抱抱動畫放一次，之後停著呼吸抱著 */
    else play(kind);
    pet.classList.toggle('flip', !!flip);
    yu.state = 'duo';
    if (kind === 'duoHug') cryRuns = 0;   /* 抱完就不哭了 */
    refresh();
  }
  function join() {
    var kind = xiCrying() ? 'duoHug' : 'duoHand';
    duoStart(kind, (x + yu.x) / 2, x > yu.x);
  }
  function separate(picked) {
    var o = duoOff(), gy = groundY();
    yu.x = clamp(x + o.yu, minX(), maxX()); yu.y = gy; yu.state = 'stand'; yuPlay('yStand');
    x = clamp(x + o.xi, minX(), maxX()); y = gy;
    duo = null; pet.classList.remove('flip');
    if (picked !== 'xi') toIdle();
  }
  function startCarry(d) {
    x = clamp(x + duoOff().xi, minX(), maxX()); duo = null;
    yu.state = 'carried';
    run('krun', 'duoCarry', d, 200);
  }
  function putDown() {
    duoStart('duoHand', x - META.duoHand.offL * S, false);
  }
  function launchYu(vxIn) {
    yu.state = 'fall'; yu.x = x; yu.y = y - META.duoCarry.h * S * 0.5;
    yu.vx = vxIn; yu.vy = -360; yuPlay('yUp'); yu.end = now() + 120;
  }

  /* --- 拎宥琳 --- */
  function yuDown(e) {
    if (e.button && e.button !== 0) return;
    var fromDuo = yu.state === 'duo' && mode === 'duo';
    if (yu.state !== 'stand' && yu.state !== 'land' && !fromDuo) return;
    e.preventDefault();
    try { yuSpr.setPointerCapture(e.pointerId); } catch (er) {}
    down = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: e.clientX - yu.x, oy: e.clientY - yu.y, moved: false, lx: e.clientX, lt: now(), vx: 0, pvx: 0, pick: 'yu', solo: !fromDuo };
    activity();
  }
  function yuStartDrag(e, d) {
    if (!d.solo) {
      if (mode === 'duo') separate('yu');
      else if (anim === 'duoCarry') { yu.x = x; yu.y = y - META.duoCarry.h * S * 0.45; if (mode === 'krun') { toIdle(); } }
    }
    yu.state = 'drag'; yuPlay('yDangle'); yu.pend = 0; yu.swingT = 0;
    var hh = yuH('yDangle');
    d.ox = e.clientX - yu.x; d.oy = Math.min(e.clientY - yu.y, -hh * 0.55);
  }
  function yuDragMove(e, d) {
    var t = now(), dt = Math.max(1, t - d.lt);
    d.vx = d.vx * 0.6 + ((e.clientX - d.lx) / dt * 1000) * 0.4;
    d.lx = e.clientX; d.lt = t;
    yu.x = clamp(e.clientX - d.ox, minX(), maxX());
    yu.y = clamp(e.clientY - d.oy, 60, groundY());
  }
  function yuDrop(d) {
    yu.vx = clamp(d.vx * 0.5, -700, 700); yu.vy = 0;
    if (xiCanMeet() && Math.abs(yu.x - x) < dropDist()) yu.vx = 0;   /* 丟在希度旁邊就直直落下 */
    if (groundY() - yu.y < 30 && Math.abs(yu.vx) < 120) { yu.y = groundY(); yuLand(); return; }
    yu.state = 'fall'; yuPlay('yUp'); yu.end = now() + 90;
  }
  function yuLand() {
    dust(yu.x - 14, yu.y - 3, -9); dust(yu.x + 14, yu.y - 3, 9);
    yu.state = 'land'; yuPlay('yLand'); yu.end = now() + 200;
  }

  /* --- 每一格 --- */
  function yuStep(t, dt) {
    if (petOff) { yuRender(false); yPeekEl.style.display = 'none'; return; }
    var want = is2521();
    if (want && !in2521 && unlocked && loaded && ready()) enter2521();
    else if (!want && in2521) leave2521();
    /* 宥琳在場時正在看漫畫就收起來 */
    if (in2521 && yu.state !== 'off' && (mode === 'read' || mode === 'goread' || (mode === 'once' && anim === 'comic'))) toIdle();
    var gy = groundY();

    /* 右邊探頭 */
    if (yu.state === 'peek') {
      var pm = META.yPeek, Cw = Math.max.apply(null, pm.vis) * pm.g * S + 2;
      yPeekEl.style.display = 'block';
      yPeekEl.style.width = Cw + 'px'; yPeekEl.style.height = (pm.h * S) + 'px';
      yPeekEl.style.bottom = (isDesk() ? 50 : innerHeight - barTop() + 36) + 'px';
      bg(yPeekHead, 'yPeek', 0);
      if (yPeekPhase === 'wait') {
        yPeekHead.style.visibility = 'hidden';
        if (t >= yPeekAt) { yPeekPhase = 'play'; yPeekF = 0; yPeekFt = 0; }
      } else {
        yPeekFt += dt;
        while (yPeekFt >= pm.pd[yPeekF]) {
          yPeekFt -= pm.pd[yPeekF]; yPeekF++;
          if (yPeekF >= pm.vis.length) { yPeekF = -1; yPeekPhase = 'wait'; yPeekAt = t + rnd(1800, 3500); break; }
        }
        if (yPeekF >= 0) {
          yPeekHead.style.visibility = '';
          yPeekHead.style.left = (Cw - pm.vis[yPeekF] * pm.g * S) + 'px';
        } else yPeekHead.style.visibility = 'hidden';
      }
      if (meetPending && where === 'free' && ['drag', 'fall', 'land', 'flop', 'trip', 'gohug'].indexOf(mode) < 0) startGoHug();
    } else yPeekEl.style.display = 'none';

    /* 宥琳本人 */
    var showYu = false, key = yu.anim, idx = 0;
    if (yu.state === 'stand') {
      yu.y = gy; showYu = true;
      if (t - mouseAt < 1500 && mouseX >= 0) { key = 'yLook'; idx = lookFrameAt(yu.x, yu.y - yuH('yLook') * 0.78); }
      else key = 'yStand';
      if (where === 'free' && ['krun', 'flee'].indexOf(mode) >= 0 && Math.abs(x - yu.x) < touchDist()) join();
    } else if (yu.state === 'drag') {
      showYu = true; key = 'yDangle';
      yu.swingT += dt;
      var base = Math.sin(yu.swingT / 2400 * Math.PI * 2);
      var push = down ? clamp(-down.vx / 700, -1, 1) : 0;
      if (down) down.vx *= Math.pow(0.02, dt / 1000);
      yu.pend += ((base * (1 - Math.abs(push) * 0.6) + push * 1.2) - yu.pend) * Math.min(1, dt / 90);
      idx = clamp(Math.round(2 + yu.pend * 2), 0, 4);
    } else if (yu.state === 'fall') {
      showYu = true;
      yu.vy += 2600 * dt / 1000; yu.y += yu.vy * dt / 1000;
      yu.x += yu.vx * dt / 1000; yu.vx *= Math.pow(0.2, dt / 1000);
      if (yu.x < minX() || yu.x > maxX()) { yu.vx = -yu.vx * 0.5; yu.x = clamp(yu.x, minX(), maxX()); }
      if (yu.anim === 'yUp' && t >= yu.end) yuPlay('yArms');
      key = yu.anim;
      if (yu.y >= gy) { yu.y = gy; yuLand(); key = 'yLand'; }
    } else if (yu.state === 'land') {
      showYu = true; yu.y = gy; key = yu.anim;
      /* 剛落地、還在站穩時跑過來撞到也算碰到 */
      if (where === 'free' && ['krun', 'flee'].indexOf(mode) >= 0 && Math.abs(x - yu.x) < touchDist()) { yu.state = 'stand'; join(); yuRender(false); return; }
      if (t >= yu.end) {
        if (yu.anim === 'yLand') { yuPlay('ySettle'); yu.end = t + 480; key = 'ySettle'; }
        else {
          yu.state = 'stand'; key = 'yStand';
          if (xiCanMeet() && Math.abs(x - yu.x) < dropDist()) join();
        }
      }
    }
    yuRender(showYu, key, idx);
  }
  function yuRender(on, key, idx) {
    yuEl.classList.toggle('on', on);
    if (!on) return;
    bg(yuSpr, key, idx);
    var w = META[key].w * S, h = META[key].h * S;
    yuEl.style.width = w + 'px'; yuEl.style.height = h + 'px';
    yuEl.style.transform = 'translate(' + (yu.x - w / 2) + 'px,' + (yu.y - h) + 'px)';
    yuEl.classList.toggle('breath', key === 'yStand');
  }
  function lookFrameAt(hx, hy) { return lookFrame(hx, hy); }

  /* ---------- start ---------- */
  function start() {
    makeEls(); yuMake();
    peek.addEventListener('pointerenter', function () { peekHover = true; });
    peek.addEventListener('pointerleave', function () { peekHover = false; });
    peek.style.touchAction = 'none';
    peek.addEventListener('pointerdown', function (e) {
      if (isDesk()) return;
      if (e.button && e.button !== 0) return;
      e.preventDefault();
      try { peek.setPointerCapture(e.pointerId); } catch (er) {}
      down = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: 0, oy: 0, moved: false, lx: e.clientX, lt: now(), vx: 0, pvx: 0, peek: true };
      activity();
    });
    peek.addEventListener('pointermove', onMove);
    peek.addEventListener('pointerup', onUp);
    peek.addEventListener('pointercancel', onUp);
    var s = null;
    var obs = new MutationObserver(function () { refresh(); });
    function watch() {
      var cur = shell();
      if (cur && cur !== s) { s = cur; obs.observe(cur, { attributes: true, attributeFilter: ['class'] }); refresh(); }
    }
    setInterval(watch, 500); watch();
    if (mqDesk.addEventListener) mqDesk.addEventListener('change', refresh); else if (mqDesk.addListener) mqDesk.addListener(refresh);
    addEventListener('resize', function () {
      if (where === 'free') { x = clamp(x, minX(), maxX()); if (mode !== 'drag' && mode !== 'fall') y = groundY(); }
      refresh();
    });
    if (unlocked) loadSprites();
    toIdle();
    requestAnimationFrame(frame);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();

  window.Xiaoxi = {
    seconds: function () { return seconds; },
    unlockAt: UNLOCK_SEC,
    isUnlocked: function () { return unlocked; },
    unlockNow: function () { seconds = UNLOCK_SEC; lsSet(K_T, String(seconds)); doUnlock(); },
    skipTo: function (s) { seconds = Math.min(s, UNLOCK_SEC - 1); lsSet(K_T, String(seconds)); placeProg(); },
    reset: function () {
      lsDel(K_T); lsDel(K_U); seconds = 0; unlocked = false; where = 'home'; cryRuns = 0;
      pet.classList.remove('drag', 'flip'); angle = 0; toIdle(); refresh();
    }
  };
})();
