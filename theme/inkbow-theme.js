/* 墨弓对决 · 主题层
 * 内核 theme/m3e-core.js 逐值取自实验田 md3e-try 的 drop-in/aosp 真源
 * (dynamicColor.ts / monetStyleSpec.ts, AOSP android-17.0.0_r1 + MCU)
 * 与 sandtrix-vite 的 src/theme/imagePalette.ts（图片取色分析）。
 * 本层负责：主题面板、上传图片取色、把派生 M3 角色贯穿进 iframe 内水墨变量。
 * 纯静态、零依赖、零联网。 */
(function () {
  'use strict';
  var C = window.M3ECore;
  if (!C) { console.error('[墨弓主题] 内核未加载'); return; }
  var KEY = 'inkbow-theme-prefs-v1';
  var DEFAULTS = { mode: 'ink', seed: '#8a6d1f', variant: 'tonal_spot', light: 'auto' };
  var prefs = loadPrefs();
  var frame = null, styleEl = null, chipsEl = null, previewEl = null, statusEl = null;

  function loadPrefs() {
    try { return Object.assign({}, DEFAULTS, JSON.parse(localStorage.getItem(KEY) || '{}')); }
    catch (e) { return Object.assign({}, DEFAULTS); }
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
    '.ib-preview{display:flex;align-items:center;gap:12px;margin:0 0 16px}',
    '.ib-preview svg{width:44px;height:44px;flex:none;border-radius:50%}',
    '.ib-meta{font-size:11px;line-height:1.6;color:var(--ib-muted);letter-spacing:.04em}',
    '.ib-status{font-size:11px;line-height:1.5;color:var(--ib-muted);min-height:1.5em;margin:0}',
    '.ib-foot{margin-top:12px;padding-top:12px;border-top:1px solid var(--ib-line);font-size:10px;color:var(--ib-muted);letter-spacing:.06em}'
  ].join('\n');

  function shellVars() {
    /* 水墨原色恒为浅色宣纸，面板须与壳页/iframe 同调，避免"游戏浅、面板深"割裂 */
    var d = prefs.mode === 'ink' ? false : isDark();
    var t = prefs.mode === 'm3' ? C.buildM3Theme(prefs.seed, prefs.variant, d)
                               : C.buildM3Theme('#8a6d1f', 'tonal_spot', false);
    var st = document.documentElement.style;
    st.setProperty('--ib-surface', d ? '#292936' : '#faf6ea');
    st.setProperty('--ib-ink', d ? '#f2ecdc' : '#2b2118');
    st.setProperty('--ib-muted', d ? '#a7a7ca' : 'rgba(43,33,24,.62)');
    st.setProperty('--ib-line', d ? '#3C3C4F' : 'rgba(43,33,24,.28)');
    st.setProperty('--ib-hover', d ? '#3C3C4F' : 'rgba(43,33,24,.07)');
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
      '<div class="ib-sec">配色方案</div><div class="ib-row" id="ib-variants" role="group" aria-label="配色方案"></div>',
      '<div class="ib-sec">明暗</div><div class="ib-row" id="ib-light" role="group" aria-label="明暗"></div>',
      '<div class="ib-sec">从图片取色</div>',
      '<label class="ib-drop" id="ib-drop">点选或拖入图片 · 仅本地解析<input type="file" accept="image/*" aria-label="上传图片取色"></label>',
      '<div class="ib-row" id="ib-seeds" role="group" aria-label="图片候选种子"></div>',
      '<p class="ib-status" id="ib-status" role="status"></p>',
      '<div class="ib-foot">水墨原色 · AOSP17 动态色 · 本地取色</div>'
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
        prefs.mode = 'm3'; prefs.variant = v.id; savePrefs(); apply(); render();
      });
      box.appendChild(b);
    });
    var ib = document.createElement('button'); ib.type = 'button'; ib.className = 'ib-chip';
    ib.dataset.variant = '__ink'; ib.textContent = '水墨原色'; ib.title = '恢复游戏原生宣纸配色';
    ib.addEventListener('click', function () { prefs.mode = 'ink'; prefs.light = 'auto'; savePrefs(); apply(); render(); });
    box.appendChild(ib);
    /* 明暗三档 */
    [['auto', '跟随系统'], ['light', '浅色'], ['dark', '深色']].forEach(function (p) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'ib-chip';
      b.textContent = p[1]; b.dataset.light = p[0];
      b.addEventListener('click', function () { prefs.light = p[0]; prefs.mode = 'm3'; savePrefs(); apply(); render(); });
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
            prefs.mode = 'm3'; prefs.seed = s.hex; savePrefs(); apply(); render();
          });
          b.setAttribute('aria-pressed', String(prefs.seed.toLowerCase() === s.hex.toLowerCase() && prefs.mode === 'm3'));
          chipsEl.appendChild(b);
        });
        prefs.mode = 'm3'; prefs.seed = a.dominant; savePrefs(); apply(); render();
        status('已取样 ' + a.sampled + ' 像素 · ' + a.seeds.length + ' 枚候选 · 主色 ' + a.dominant);
      } catch (e) { status('图片解析失败，换一张试试'); }
    }
    panel.__status = status;
  }

  /* —— 贯穿：M3 角色 → iframe 内 19 个水墨变量 —— */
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
    Object.keys(MAP(C.buildM3Theme('#8a6d1f', 'tonal_spot', false))).forEach(function (k) {
      r.style.removeProperty(k);
    });
  }
  function overrideRules(t) {
    /* 原作若干硬编码宣纸底色/渐变改为变量驱动，保证明暗两档一致 */
    return [
      'body{background:' + t.surfaceContainer + '!important}',
      '.mg-hud-btn,.mg-corner-btn,.mg-mode-pill,.mg-chip,.mg-panel,.mg-card{',
      '  background:' + t.surfaceContainerLow + '!important;color:' + t.onSurface + '!important;',
      '  border-color:' + rgba(t.onSurface, .35) + '!important}',
      '.mg-badge,.mg-key,.mg-num{background:' + t.primary + '!important;color:' + t.onPrimary + '!important}'
    ].join('\n');
  }
  function apply() {
    if (!frame) return;
    var doc;
    try { doc = frame.contentDocument; } catch (e) { return; }
    if (!doc || !doc.documentElement) return;
    shellVars();
    var r = doc.documentElement;
    clean(doc);
    var d = isDark(), t = C.buildM3Theme(prefs.seed, prefs.variant, d);
    var container = document.querySelector('.fixed.inset-0');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.appendChild(meta); }
    if (prefs.mode === 'ink') {
      if (container) container.style.background = '';
      meta.content = '#e9e1cf';
      return;
    }
    var m = MAP(t);
    Object.keys(m).forEach(function (k) { r.style.setProperty(k, m[k]); });
    styleEl = doc.createElement('style'); styleEl.id = 'ib-theme-override';
    styleEl.textContent = ':root{color-scheme:' + (d ? 'dark' : 'light') + '}\n' + overrideRules(t);
    doc.head.appendChild(styleEl);
    if (container) container.style.background = t.surfaceContainer;
    meta.content = t.surfaceContainer;
  }

  /* —— 面板渲染：三色拼盘（ColorOptionIconView 四象限，c0==c1 合上半）—— */
  function previewSVG(colors) {
    var c = colors;
    return '<svg viewBox="0 0 40 40" aria-hidden="true">' +
      '<path d="M20 20 L20 0 A20 20 0 0 1 40 20 Z" fill="' + c[1] + '"/>' +
      '<path d="M20 20 L20 0 A20 20 0 0 0 0 20 Z" fill="' + c[0] + '"/>' +
      '<path d="M20 20 L0 20 A20 20 0 0 0 20 40 Z" fill="' + c[2] + '"/>' +
      '<path d="M20 20 L40 20 A20 20 0 0 1 20 40 Z" fill="' + c[3] + '"/></svg>';
  }
  function render() {
    var d = isDark();
    var style = C.THEME_STYLE_SPECS[prefs.variant] ? prefs.variant : 'tonal_spot';
    var p = C.buildSchemePreviewColors(prefs.seed, style, d);
    previewEl.innerHTML = previewSVG(p.colors);
    var t = C.buildM3Theme(prefs.seed, prefs.variant, d);
    var meta = document.querySelector('#ib-meta');
    if (meta) meta.textContent = prefs.mode === 'ink'
      ? '水墨原色 · 宣纸与墨分五色'
      : C.SCHEME_VARIANTS.filter(function (v) { return v.id === prefs.variant; })[0].name +
        ' · ' + prefs.seed + ' · ' + (d ? '深色' : '浅色') + ' · 主色 ' + t.primary;
    document.querySelectorAll('[data-variant]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(
        (b.dataset.variant === '__ink' && prefs.mode === 'ink') ||
        (b.dataset.variant !== '__ink' && prefs.mode === 'm3' && b.dataset.variant === prefs.variant)));
    });
    document.querySelectorAll('[data-light]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.light === prefs.light));
    });
    Array.prototype.forEach.call(chipsEl.children, function (b) {
      var hex = (b.getAttribute('aria-label') || '').split(' ').pop();
      b.setAttribute('aria-pressed', String(prefs.mode === 'm3' && hex.toLowerCase() === prefs.seed.toLowerCase()));
    });
  }

  function boot() {
    frame = document.querySelector('iframe[title*="墨弓对决"]') || document.querySelector('iframe');
    if (!frame) return;
    buildPanel(); shellVars(); render();
    frame.addEventListener('load', apply);
    if (frame.contentDocument && frame.contentDocument.readyState === 'complete') apply();
    if (window.matchMedia) {
      var mq = matchMedia('(prefers-color-scheme: dark)');
      if (mq.addEventListener) mq.addEventListener('change', function () { if (prefs.light === 'auto') { apply(); render(); } });
    }
    window.InkBowTheme = {
      apply: apply,
      prefs: function () { return Object.assign({}, prefs); },
      set: function (patch) { Object.assign(prefs, patch); savePrefs(); apply(); render(); },
      core: C
    };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
