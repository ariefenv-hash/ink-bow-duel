/* 墨弓对决 · 主题层
 * 内核 theme/m3e-core.js 逐值取自实验田 md3e-try 的 drop-in/aosp 真源
 * (dynamicColor.ts / monetStyleSpec.ts, AOSP android-17.0.0_r1 + MCU)
 * 与 sandtrix-vite 的 src/theme/imagePalette.ts（图片取色分析）。
 * 本层负责：主题面板、上传图片取色、把派生 M3 角色贯穿进 iframe 内水墨变量、
 * 以及把游戏原有设置（音量 / 静音 / 画质 / 横屏）代理收纳进同一面板。
 * 【融合口径】只代理驱动 iframe 内已有控件，不复制控件逻辑、不新增存储键、
 * 不引入 M3 switch / slider 组件（守「墨弓例外」）、不改 2.4MB 游戏本体；
 * 同源 storage 事件做反向同步，保证面板与游戏内操作双向一致。
 *
 * 【口径】「月白黛青」只是默认配置色（默认种子 #334A4D + 柔和方案 + 跟随系统），
 * 不是一套锁定的静态色板。所有角色一律由 buildM3Theme(seed, variant, dark) 真源管线派生；
 * 上传图片取色 / 选变体 / 切明暗都直接改 seed·variant·light，换啥是啥，不再回落到默认。
 * 纯静态、零依赖、零联网。 */
(function () {
  'use strict';
  var C = window.M3ECore;
  if (!C) { console.error('[墨弓主题] 内核未加载'); return; }
  var KEY = 'inkbow-theme-prefs-v1';
  /* A 组 · 月白黛青：默认配置色
   * 色值考据：中科院科技情报编委会名词室色谱 / 中国色 zhongguose.com；
   * 结构考据：色韵 cncolor.art「底色 65-75% / 点缀 3-8%、不用纯黑纯白收边」、in5.cn 新中式五角色组。
   * 鸦青 #334A4D 作默认种子；其经 HCT 派生的 surfaceContainerLow #EFF5F5、
   * surfaceContainer #E9EFF0、onSurface #171D1D 天然落在月白/霜色/玄灰的冷青白区间，
   * 取代原作暖米白 #f2ecdc / #e9e1cf / #d8d0bc 的奶油观感。
   * 这些色名只用于说明默认值，运行时不硬编码任何纸面色。 */
  var DEFAULT_SEED = '#334A4D';
  var DEFAULTS = { previewMode: 'three', seed: DEFAULT_SEED, variant: 'tonal_spot', light: 'auto' };
  var prefs = loadPrefs();
  var frame = null, styleEl = null, chipsEl = null, previewEl = null, statusEl = null;

  function loadPrefs() {
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
    /* 旧版曾存 mode:'ink' 的静态色板开关，本版一律忽略，回到统一管线 */
    return { previewMode: saved.previewMode === 'four' ? 'four' : 'three',
             seed: saved.seed || DEFAULTS.seed, variant: saved.variant || DEFAULTS.variant,
             light: saved.light || DEFAULTS.light };
  }
  function savePrefs() { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) {} }
  function isDark() {
    return prefs.light === 'dark' ||
      (prefs.light === 'auto' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
  }
  function rgba(hex, a) {
    var n = C.argbFromHex(hex);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function theme() { return C.buildM3Theme(prefs.seed, prefs.variant, isDark()); }

  /* —— 面板骨架（扁平态、无渐变、无重阴影）—— */
  var css = [
    '.ib-fab,.ib-panel,.ib-btn,.ib-chip{font-family:inherit;-webkit-tap-highlight-color:transparent}',
    '.ib-fab{position:fixed;left:10px;bottom:10px;z-index:30;height:36px;display:flex;align-items:center;gap:8px;',
    'padding:0 14px;border:1px solid var(--ib-line);border-radius:10px;background:var(--ib-surface);',
    'color:var(--ib-ink);font-size:13px;letter-spacing:.12em;cursor:pointer}',
    '.ib-fab:hover,.ib-btn:hover,.ib-chip:hover{background:var(--ib-hover)}',
    '.ib-fab:focus-visible,.ib-btn:focus-visible,.ib-chip:focus-visible,.ib-seed:focus-visible{outline:2px solid var(--ib-accent);outline-offset:2px}',
    '.ib-panel{position:fixed;left:10px;bottom:54px;z-index:31;width:min(340px,calc(100vw - 20px));',
    'max-height:min(70vh,620px);overflow:auto;box-sizing:border-box;padding:18px 18px 16px;',
    'border:1px solid var(--ib-line);border-radius:16px;background:var(--ib-surface);color:var(--ib-ink);',
    'font-family:var(--ib-brush),"Songti SC",serif;letter-spacing:.02em;overscroll-behavior:contain}',
    '.ib-panel[hidden]{display:none}',
    '.ib-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}',
    '.ib-title{font-size:17px;letter-spacing:.16em;margin:0}',
    '.ib-close{width:30px;height:30px;border:1px solid var(--ib-line);border-radius:9px;',
    'background:transparent;color:var(--ib-ink);font-size:16px;cursor:pointer;line-height:1}',
    '.ib-sec{margin:0 0 8px;font-size:12px;letter-spacing:.14em;color:var(--ib-muted)}',
    '.ib-row{display:flex;flex-wrap:wrap;gap:7px;margin:0 0 16px}',
    '.ib-chip,.ib-btn{border:1px solid var(--ib-line);border-radius:9px;background:transparent;',
    'color:var(--ib-ink);font-size:12px;padding:7px 11px;cursor:pointer;letter-spacing:.06em}',
    '.ib-chip[aria-pressed="true"],.ib-btn[aria-pressed="true"]{background:var(--ib-accent);border-color:var(--ib-accent);color:var(--ib-on-accent)}',
    '.ib-seed{width:26px;height:26px;padding:0;border:2px solid transparent;border-radius:50%;cursor:pointer;background-clip:padding-box}',
    '.ib-seed[aria-pressed="true"]{border-color:var(--ib-ink);box-shadow:inset 0 0 0 2px var(--ib-surface)}',
    '.ib-drop{border:1px dashed var(--ib-line);border-radius:10px;padding:10px 12px;font-size:12px;',
    'color:var(--ib-muted);cursor:pointer;text-align:center;margin:0 0 8px}',
    '.ib-drop.over{border-color:var(--ib-accent);color:var(--ib-ink)}',
    '.ib-drop input[type=file]{position:absolute;width:1px;height:1px;opacity:0}',
    '.ib-preview{display:flex;align-items:center;gap:12px;margin:0 0 8px}',
    '.ib-view{margin:0 0 16px;gap:6px}',
    '.ib-preview svg{width:44px;height:44px;flex:none;border-radius:50%}',
    '.ib-meta{font-size:11px;line-height:1.6;color:var(--ib-muted);letter-spacing:.04em}',
    '.ib-status{font-size:11px;line-height:1.5;color:var(--ib-muted);min-height:1.5em;margin:0}',
    '.ib-foot{margin-top:12px;padding-top:12px;border-top:1px solid var(--ib-line);font-size:10px;color:var(--ib-muted);letter-spacing:.06em}',
    '.ib-game-val{font-size:12px;color:var(--ib-muted);align-self:center;letter-spacing:.06em;',
    ' min-width:3.4em;text-align:center}',
    '.ib-sec-game{margin-top:4px;padding-top:12px;border-top:1px solid var(--ib-line)}'
  ].join('\n');

  /* 面板外壳也用同一套派生 tokens：上传图片后面板与游戏一起换，不出现"面板固定、游戏变了" */
  function shellVars(t) {
    var st = document.documentElement.style;
    st.setProperty('--ib-surface', t.surfaceContainerLow);
    st.setProperty('--ib-ink', t.onSurface);
    st.setProperty('--ib-muted', t.onSurfaceVariant);
    st.setProperty('--ib-line', t.outlineVariant);
    st.setProperty('--ib-hover', t.surfaceContainerHigh);
    st.setProperty('--ib-accent', t.primary);
    st.setProperty('--ib-on-accent', t.onPrimary);
    st.setProperty('--ib-brush', '"Ma Shan Zheng","Songti SC",serif');
  }

  function buildPanel() {
    var st = document.createElement('style'); st.id = 'ib-theme-css'; st.textContent = css;
    document.head.appendChild(st);
    var fab = document.createElement('button');
    fab.className = 'ib-fab'; fab.type = 'button'; fab.setAttribute('aria-label', '主题设置');
    fab.setAttribute('aria-expanded', 'false'); fab.innerHTML = '◐ 主题';
    var panel = document.createElement('section');
    panel.className = 'ib-panel'; panel.hidden = true;
    panel.setAttribute('aria-label', '主题设置');
    panel.innerHTML = [
      '<div class="ib-head"><h2 class="ib-title">墨色 · 主题</h2>',
      '<button class="ib-close" type="button" aria-label="关闭">×</button></div>',
      '<div class="ib-preview"><span id="ib-preview"></span>',
      '<div class="ib-meta" id="ib-meta"></div></div>',
      '<div class="ib-row ib-view" id="ib-view" role="group" aria-label="拼盘查看"></div>',
      '<div class="ib-sec">配色方案</div><div class="ib-row" id="ib-variants" role="group" aria-label="配色方案"></div>',
      '<div class="ib-sec">明暗</div><div class="ib-row" id="ib-light" role="group" aria-label="明暗"></div>',
      '<div class="ib-sec">从图片取色</div>',
      '<label class="ib-drop" id="ib-drop">点选或拖入图片 · 仅本地解析<input type="file" accept="image/*" aria-label="上传图片取色"></label>',
      '<div class="ib-row" id="ib-seeds" role="group" aria-label="图片候选种子"></div>',
      '<p class="ib-status" id="ib-status" role="status"></p>',
      '<div class="ib-sec ib-sec-game">游戏设置</div>',
      '<div class="ib-row" id="ib-game-vol" role="group" aria-label="音量"></div>',
      '<div class="ib-row" id="ib-game-perf" role="group" aria-label="画质"></div>',
      '<div class="ib-row" id="ib-game-toggle" role="group" aria-label="声音与横屏"></div>',
      '<div class="ib-foot">配色基于 AOSP17 动态色</div>'
    ].join('');
    document.body.appendChild(fab); document.body.appendChild(panel);
    previewEl = panel.querySelector('#ib-preview');
    chipsEl = panel.querySelector('#ib-seeds');
    statusEl = panel.querySelector('#ib-status');
    fab.addEventListener('click', function () {
      panel.hidden = !panel.hidden;
      fab.setAttribute('aria-expanded', String(!panel.hidden));
      if (!panel.hidden) render();
    });
    panel.querySelector('.ib-close').addEventListener('click', function () {
      panel.hidden = true; fab.setAttribute('aria-expanded', 'false');
    });
    /* 10 变体：实验田 SCHEME_VARIANTS 原序 */
    var box = panel.querySelector('#ib-variants');
    C.SCHEME_VARIANTS.forEach(function (v) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ib-chip';
      b.textContent = v.name; b.title = v.hint; b.dataset.variant = v.id;
      b.setAttribute('aria-label', '配色方案 ' + v.name);
      b.addEventListener('click', function () {
        prefs.variant = v.id; savePrefs(); apply(); render();
      });
      box.appendChild(b);
    });
    /* 动作按钮：只复位默认配置色，不是可切换的静态色板 */
    var reset = document.createElement('button'); reset.type = 'button'; reset.className = 'ib-chip';
    reset.dataset.action = 'reset'; reset.textContent = '恢复默认';
    reset.title = '月白黛青默认种子 #334A4D · 柔和方案 · 跟随系统';
    reset.setAttribute('aria-label', '恢复默认配置色');
    reset.addEventListener('click', function () {
      prefs.seed = DEFAULTS.seed; prefs.variant = DEFAULTS.variant; prefs.light = DEFAULTS.light;
      savePrefs(); apply(); render(); panel.querySelector('#ib-status').textContent = '已恢复默认配置色';
    });
    box.appendChild(reset);
    var viewBox = panel.querySelector('#ib-view');
    [['three', '三色拼盘'], ['four', '完整四色']].forEach(function (p) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ib-chip';
      b.textContent = p[1]; b.dataset.view = p[0];
      b.addEventListener('click', function () {
        prefs.previewMode = p[0]; savePrefs(); render();
        panel.querySelector('#ib-status').textContent = p[0] === 'four' ? '已切至完整四色查看' : '已回到三色拼盘';
      });
      viewBox.appendChild(b);
    });
    /* 明暗三档 */
    [['auto', '跟随系统'], ['light', '浅色'], ['dark', '深色']].forEach(function (p) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ib-chip';
      b.textContent = p[1]; b.dataset.light = p[0];
      b.addEventListener('click', function () { prefs.light = p[0]; savePrefs(); apply(); render(); });
      panel.querySelector('#ib-light').appendChild(b);
    });
    /* 图片取色：点选 + 拖放 */
    var drop = panel.querySelector('#ib-drop'), input = drop.querySelector('input');
    input.addEventListener('change', function () { if (input.files[0]) handleFile(input.files[0]); input.value = ''; });
    ['dragenter', 'dragover'].forEach(function (e) {
      drop.addEventListener(e, function (ev) { ev.preventDefault(); drop.classList.add('over'); });
    });
    ['dragleave', 'drop'].forEach(function (e) {
      drop.addEventListener(e, function (ev) { ev.preventDefault(); drop.classList.remove('over'); });
    });
    drop.addEventListener('drop', function (ev) {
      var f = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
      if (f) handleFile(f);
    });
    function status(s) { statusEl.textContent = s; }
    async function handleFile(file) {
      if (!/^image\//.test(file.type)) { status('请选择图片文件'); return; }
      status('解析中…');
      try {
        var a = await C.analyzeImage(file);
        chipsEl.innerHTML = '';
        a.seeds.forEach(function (s) {
          var b = document.createElement('button'); b.type = 'button'; b.className = 'ib-seed';
          b.style.background = s.hex; b.title = s.hex + ' · 占比 ' + s.population;
          b.setAttribute('aria-label', '图片取色 ' + s.hex);
          b.addEventListener('click', function () {
            prefs.seed = s.hex; savePrefs(); apply(); render();
          });
          b.setAttribute('aria-pressed', String(prefs.seed.toLowerCase() === s.hex.toLowerCase()));
          chipsEl.appendChild(b);
        });
        /* 图片主色直接成为新种子，之后整套角色仍由真源管线派生；不回落默认 */
        prefs.seed = a.dominant; savePrefs(); apply(); render();
        status('已取样 ' + a.sampled + ' 像素 · ' + a.seeds.length + ' 枚候选 · 主色 ' + a.dominant);
      } catch (e) { status('图片解析失败，换一张试试'); }
    }
    panel.__status = status;

    /* ===== 游戏设置融合：代理驱动 iframe 内原有控件 =====
     * 音量 volRange / 静音 btnMute / 画质 perfBtn / 横屏 rotBtn 都是游戏自己的控件，
     * 这里只发事件、读状态；游戏侧存档、音效引擎、重绘逻辑一律不碰。 */
    var PERF_ORDER = ['smooth', 'balanced', 'high', 'ultra'];
    var PERF_LABEL = ['流畅', '均衡', '高清', '极致'];
    var volBox = panel.querySelector('#ib-game-vol');
    var perfBox = panel.querySelector('#ib-game-perf');
    var toggleBox = panel.querySelector('#ib-game-toggle');

    function gameDoc() {
      if (!frame) return null;
      try { return frame.contentDocument; } catch (e) { return null; }
    }
    /* 读游戏当前状态：全部来自游戏 DOM / 游戏自己的 localStorage 键 */
    function gameState() {
      var d = gameDoc();
      if (!d || !d.documentElement) return null;
      var v = d.getElementById('volRange'), mute = d.getElementById('icVol');
      var perf = d.getElementById('perfBtn'), rot = d.getElementById('rotBtn');
      var valEl = d.getElementById('volVal');
      if (!v || !rot) return null;
      var pk;
      try { pk = localStorage.getItem('mogong_perf'); } catch (e) {}
      var pi = PERF_ORDER.indexOf(pk);
      if (pi < 0 && perf) {
        var txt = perf.textContent || '';
        for (var i = 0; i < PERF_LABEL.length; i++) if (txt.indexOf(PERF_LABEL[i]) >= 0) pi = i;
      }
      if (pi < 0) pi = 2;
      return {
        vol: parseInt(v.value, 10) || 0,
        volText: valEl ? valEl.textContent : (v.value + '%'),
        muted: mute ? !!mute.hidden : false,
        perf: pi,
        rot: rot.getAttribute('aria-pressed') === 'true'
      };
    }
    /* 发事件到游戏控件：input / change / click，完全沿用游戏自己的处理链 */
    function setGameVol(nv) {
      var d = gameDoc(); if (!d) return;
      var v = d.getElementById('volRange'); if (!v) return;
      v.value = String(Math.max(0, Math.min(100, nv)));
      v.dispatchEvent(new (d.defaultView.Event)('input', { bubbles: true }));
      v.dispatchEvent(new (d.defaultView.Event)('change', { bubbles: true }));
    }
    function clickGame(id) {
      var d = gameDoc(); if (!d) return;
      var e = d.getElementById(id); if (e) e.click();
    }
    function choosePerf(target) {
      var st = gameState(); if (!st) return;
      /* perfBtn 只支持「循环下一档」；按 PERFS 原序补差次点击到目标档 */
      var steps = (target - st.perf + PERF_ORDER.length) % PERF_ORDER.length;
      for (var i = 0; i < steps; i++) clickGame('perfBtn');
    }

    function chip(label, aria) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'ib-chip'; b.textContent = label;
      if (aria) b.setAttribute('aria-label', aria);
      return b;
    }
    var volDown = chip('－', '音量减一档'), volUp = chip('＋', '音量加一档');
    var volText = document.createElement('span'); volText.className = 'ib-game-val';
    volDown.addEventListener('click', function () { var st = gameState(); if (st) setGameVol(st.vol - 10); });
    volUp.addEventListener('click', function () { var st = gameState(); if (st) setGameVol(st.vol + 10); });
    volBox.appendChild(volDown); volBox.appendChild(volText); volBox.appendChild(volUp);
    PERF_LABEL.forEach(function (lab, i) {
      var b = chip(lab, '画质 ' + lab); b.dataset.perf = PERF_ORDER[i];
      b.addEventListener('click', function () { choosePerf(i); });
      perfBox.appendChild(b);
    });
    var muteBtn = chip('静音', '声音开关');
    muteBtn.addEventListener('click', function () { clickGame('btnMute'); });
    var rotBtn = chip('横屏', '切换到横屏模式');
    rotBtn.addEventListener('click', function () { clickGame('rotBtn'); });
    toggleBox.appendChild(muteBtn); toggleBox.appendChild(rotBtn);

    /* 渲染：状态一律来自游戏侧，面板不另存一份 */
    renderGame = function () {
      var st = gameState();
      if (!st) {
        volText.textContent = '—';
        return;
      }
      volText.textContent = st.volText;
      volDown.disabled = st.vol <= 0; volUp.disabled = st.vol >= 100;
      perfBox.querySelectorAll('[data-perf]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.perf === PERF_ORDER[st.perf]));
      });
      muteBtn.setAttribute('aria-pressed', String(st.muted));
      muteBtn.textContent = st.muted ? '已静音' : '静音';
      rotBtn.setAttribute('aria-pressed', String(st.rot));
      rotBtn.textContent = st.rot ? '横屏 · 开' : '横屏';
    };
  }

  /* 由 buildPanel 注入的渲染函数；iframe load / 主题 render / storage 同步时调用 */
  var renderGame = function () {};

  /* —— 贯穿：M3 角色 → iframe 内 12 个水墨变量 —— */
  var VAR_KEYS = ['--ink', '--ink-soft', '--paper', '--paper-2', '--seal', '--gold', '--bamboo',
                  '--ink-jiao', '--ink-nong', '--ink-dan', '--ink-qing', '--bleed'];
  var MAP = function (t) {
    var ink = t.onSurface, seal = t.primary;
    return {
      '--ink': ink, '--ink-soft': rgba(ink, .62),
      '--paper': t.surfaceContainerLow, '--paper-2': t.surfaceContainer,
      '--seal': seal, '--gold': t.tertiary, '--bamboo': t.secondary,
      '--ink-jiao': ink, '--ink-nong': ink,
      '--ink-dan': rgba(ink, .7), '--ink-qing': rgba(ink, .48),
      '--bleed': '0 0 1px ' + rgba(ink, .4)
    };
  };
  function clean(doc) {
    if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
    styleEl = null;
    var r = doc.documentElement;
    VAR_KEYS.forEach(function (k) { r.style.removeProperty(k); });
  }
  function overrideRules(t) {
    /* 原作大量硬编码暖米白底色/渐变（不只 body）改为派生角色驱动：
     * 实测整屏奶油来自 .mogong-stage#cfc7b2 与 .mg-overlay 的径向渐变，
     * 只改 :root 变量不会动它们。全部用同一套 M3 角色，换种子即整屏跟着换。 */
    var low = t.surfaceContainerLow, mid = t.surfaceContainer;
    return [
      'body,.mogong-stage,.mg-overlay{background:' + mid + '!important}',
      '.mg-title-inner{background-image:none!important}',
      '.mg-hud-btn,.mg-corner-btn,.mg-mode-pill,.mg-chip,.mg-panel,.mg-card,',
      '.mg-rot-toggle,.mg-ctrl-btn,.mg-ghost-btn,.mg-arrow-slot,.mg-toast,.mg-vol-pop,',
      '.mg-tut,.mg-rotate-hint,.mg-career-bar,.mg-cx-combo-row,.mg-cx-combo-empty,',
      '.mg-bet-weather,.mg-bet-card img,.mg-mode-lock,.mg-achstamp-backdrop,',
      '.mg-mode-card,.mg-daily-card,.mogong-footer{',
      '  background:' + low + '!important;color:' + t.onSurface + '!important;',
      '  border-color:' + rgba(t.onSurface, .35) + '!important}',
      '.mg-primary-btn{background:' + t.primary + '!important;color:' + t.onPrimary + '!important}',
      '.mg-badge,.mg-key,.mg-num{background:' + t.primary + '!important;color:' + t.onPrimary + '!important}'
    ].join('\n');
  }
  function apply() {
    if (!frame) return;
    var doc;
    try { doc = frame.contentDocument; } catch (e) { return; }
    if (!doc || !doc.documentElement) return;
    var t = theme(), d = isDark();
    shellVars(t);
    var r = doc.documentElement;
    clean(doc);
    var m = MAP(t);
    Object.keys(m).forEach(function (k) { r.style.setProperty(k, m[k]); });
    styleEl = doc.createElement('style'); styleEl.id = 'ib-theme-override';
    styleEl.textContent = ':root{color-scheme:' + (d ? 'dark' : 'light') + '}\n' + overrideRules(t);
    doc.head.appendChild(styleEl);
    var container = document.querySelector('.fixed.inset-0');
    if (container) container.style.background = t.surfaceContainer;
    /* 壳页自带的「全屏」按钮也是暖米白渐变，随同一套角色换，避免半旧半新 */
    var fs = document.querySelector('button[aria-label="进入全屏"]');
    if (fs) { fs.style.background = t.surfaceContainerLow; fs.style.color = t.onSurface;
              fs.style.boxShadow = 'none'; }
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
    meta.content = t.surfaceContainer;
    renderGame();
  }

  /* —— 面板渲染：三色拼盘（ColorOptionIconView 四象限，c0==c1 合上半）—— */
  /* 拼盘查看态：默认三色（ColorProviderUtil getLight/DarkThreeColorPreview，c0==c1 合上半）；
     完整四色态把浅/深两套真源 accent1 分列四象限，c2 / a3 同源于真源，
     不是自造拆色，也不是未纳入的 getPresetColorPreview（其数据源为 stub APK）。 */
  function previewColors() {
    var style = C.THEME_STYLE_SPECS[prefs.variant] ? prefs.variant : 'tonal_spot';
    var light = C.buildSchemePreviewColors(prefs.seed, style, false).colors;
    if (prefs.previewMode !== 'four') {
      return isDark() ? C.buildSchemePreviewColors(prefs.seed, style, true).colors : light;
    }
    var dark = C.buildSchemePreviewColors(prefs.seed, style, true).colors;
    return [light[0], dark[0], light[2], light[3]];
  }

  function previewSVG(colors) {
    var c = colors;
    return '<svg viewBox="0 0 40 40" aria-hidden="true">' +
      '<path d="M20 20 L20 0 A20 20 0 0 1 40 20 Z" fill="' + c[1] + '"/>' +
      '<path d="M20 20 L20 0 A20 20 0 0 0 0 20 Z" fill="' + c[0] + '"/>' +
      '<path d="M20 20 L0 20 A20 20 0 0 0 20 40 Z" fill="' + c[2] + '"/>' +
      '<path d="M20 20 L40 20 A20 20 0 0 1 20 40 Z" fill="' + c[3] + '"/></svg>';
  }
  function render() {
    var d = isDark(), t = theme();
    var style = C.THEME_STYLE_SPECS[prefs.variant] ? prefs.variant : 'tonal_spot';
    previewEl.innerHTML = previewSVG(previewColors());
    var meta = document.querySelector('#ib-meta');
    if (meta) meta.textContent =
      C.SCHEME_VARIANTS.filter(function (v) { return v.id === prefs.variant; })[0].name +
      ' · ' + prefs.seed + ' · ' + (d ? '深色' : '浅色') + ' · 主色 ' + t.primary;
    document.querySelectorAll('[data-view]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.view === (prefs.previewMode || 'three')));
    });
    document.querySelectorAll('[data-variant]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.variant === prefs.variant));
    });
    document.querySelectorAll('[data-light]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.light === prefs.light));
    });
    Array.prototype.forEach.call(chipsEl.children, function (b) {
      var hex = (b.getAttribute('aria-label') || '').split(' ').pop();
      b.setAttribute('aria-pressed', String(hex.toLowerCase() === prefs.seed.toLowerCase()));
    });
    renderGame();
  }

  function boot() {
    frame = document.querySelector('iframe[title*="墨弓对决"]') || document.querySelector('iframe');
    if (!frame) return;
    buildPanel(); shellVars(theme()); render();
    frame.addEventListener('load', apply);
    if (frame.contentDocument && frame.contentDocument.readyState === 'complete') apply();
    /* 反向同步：iframe 与壳页同源，游戏写 mogong_* 会在壳页触发 storage。
       只认游戏 4 个键，主题自己的 inkbow-theme-prefs-v1 不参与，避免两套偏好互相污染。 */
    window.addEventListener('storage', function (e) {
      if (e.key && e.key.indexOf('mogong_') === 0 && !document.querySelector('.ib-panel').hidden) renderGame();
    });
    if (window.matchMedia) {
      var mq = matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) mq.addEventListener('change', function () { if (prefs.light === 'auto') { apply(); render(); } });
    }
    window.InkBowTheme = {
      apply: apply,
      prefs: function () { return Object.assign({}, prefs); },
      set: function (patch) { Object.assign(prefs, patch); savePrefs(); apply(); render(); },
      core: C,
      gameSettings: function () { return { key: 'mogong_*', controls: ['volRange','btnMute','perfBtn','rotBtn'] }; }
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
