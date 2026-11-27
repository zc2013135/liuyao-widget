/* =========================================================
   侧边栏四宫格第 3 格：六爻摇卦
   ---------------------------------------------------------
   · 点一下 = 摇三枚铜钱落定一爻（自初爻往上），满六爻自动出本卦/变卦
   · 字面记 2、背面记 3；合 6 老阴动 / 7 少阳 / 8 少阴 / 9 老阳动
   · 卦名按八宫卦序生成（与《周易》通行 64 卦名一致）
   · 快速连点会排队，最多只凑满六爻，不会摇出第 7 爻
   · 本站 pjax 关闭，无需适配；仍留 data 标记防止重复初始化
   ========================================================= */
(function () {
  'use strict';

  /* ---------- 64 卦（八宫生成） ---------- */
  var SEEDS = [
    ['乾', [1, 1, 1]], ['兑', [1, 1, 0]], ['离', [1, 0, 1]], ['震', [1, 0, 0]],
    ['巽', [0, 1, 1]], ['坎', [0, 1, 0]], ['艮', [0, 0, 1]], ['坤', [0, 0, 0]]
  ];
  var NAMES = {
    乾: ['乾为天', '天风姤', '天山遁', '天地否', '风地观', '山地剥', '火地晋', '火天大有'],
    兑: ['兑为泽', '泽水困', '泽地萃', '泽山咸', '水山蹇', '地山谦', '雷山小过', '雷泽归妹'],
    离: ['离为火', '火山旅', '火风鼎', '火水未济', '山水蒙', '风水涣', '天水讼', '天火同人'],
    震: ['震为雷', '雷地豫', '雷水解', '雷风恒', '地风升', '水风井', '泽风大过', '泽雷随'],
    巽: ['巽为风', '风天小畜', '风火家人', '风雷益', '天雷无妄', '火雷噬嗑', '山雷颐', '山风蛊'],
    坎: ['坎为水', '水泽节', '水雷屯', '水火既济', '泽火革', '雷火丰', '地火明夷', '地水师'],
    艮: ['艮为山', '山火贲', '山天大畜', '山泽损', '火泽睽', '天泽履', '风泽中孚', '风山渐'],
    坤: ['坤为地', '地雷复', '地泽临', '地天泰', '雷天大壮', '泽天夬', '水天需', '水地比']
  };
  var PALACE = {};
  (function buildPalace() {
    function flip(x) { return 1 - x; }
    for (var s = 0; s < SEEDS.length; s++) {
      var key = SEEDS[s][0], a = SEEDS[s][1][0], b = SEEDS[s][1][1], c = SEEDS[s][1][2];
      var steps = [
        [[a, b, c], [a, b, c]],
        [[flip(a), b, c], [a, b, c]],
        [[flip(a), flip(b), c], [a, b, c]],
        [[flip(a), flip(b), flip(c)], [a, b, c]],
        [[flip(a), flip(b), flip(c)], [flip(a), b, c]],
        [[flip(a), flip(b), flip(c)], [flip(a), flip(b), c]],
        [[flip(a), flip(b), flip(c)], [a, flip(b), c]],
        [[a, b, c], [a, flip(b), c]]
      ];
      for (var i = 0; i < steps.length; i++) {
        PALACE[steps[i][0].join('') + steps[i][1].join('')] = NAMES[key][i];
      }
    }
  })();

  /* ---------- 日柱 / 旬空 ---------- */
  var L10 = '甲乙丙丁戊己庚辛壬癸'.split('');
  var B12 = '子丑寅卯辰巳午未申酉戌亥'.split('');
  var KONG = [['戌', '亥'], ['申', '酉'], ['午', '未'], ['辰', '巳'], ['寅', '卯'], ['子', '丑']];
  function dayInfo(d) {
    var n = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
    var i = ((n + 17) % 60 + 60) % 60;
    return { label: L10[i % 10] + B12[i % 12], kong: KONG[Math.floor(i / 10)] };
  }

  /* ---------- 摇卦规则 ---------- */
  function toss() {
    var coins = [], sum = 0;
    for (var i = 0; i < 3; i++) {
      var f = Math.random() < 0.5 ? '字' : '背';
      coins.push(f);
      sum += (f === '字' ? 2 : 3);
    }
    return { coins: coins, sum: sum };
  }
  function isYang(s) { return s === 7 || s === 9; }
  function isMove(s) { return s === 6 || s === 9; }
  function labelOf(s) { return s === 6 ? '老阴' : s === 7 ? '少阳' : s === 8 ? '少阴' : '老阳'; }

  /* ---------- 纵向坐标（唯一来源，改版式只动这里） ---------- */
  var CX = 65;
  var TOP_Y = 39.5, STEP = 8.2, COUNT = 6;            // 上爻 39.5，初爻 80.5
  var COIN_Y = 101, COIN_R = 5.8, COIN_GAP = 16.6;
  var IDLE_SHIFT = -42;                                // 初始态铜钱上移，视觉居中
  var HINT_IDLE = 102, HINT_CAST = 119.2, HINT_RESULT = 97;
  var GEO_S = { x1: 43, x2: 87 }, GEO_L = { x1: 16.5, x2: 54.5 }, GEO_R = { x1: 75.5, x2: 113.5 };
  var YAO_POS = ['初', '二', '三', '四', '五', '上'];

  function rowY(i) { return TOP_Y + (COUNT - 1 - i) * STEP; }

  function init() {
    // 兼容两种嵌入方式：
    //   ① 博客卡片内：.quick-card.mm-liuyao > .quick-card-body > .lyw
    //   ② 独立页面：直接就是 .lyw
    var root = document.querySelector('.mm-liuyao .lyw') || document.querySelector('.lyw');
    if (!root || root.dataset.lywInit) return;
    root.dataset.lywInit = '1';

    var svg = root.querySelector('svg');
    var gSlots = root.querySelector('.lyw-slots');
    var gLines = root.querySelector('.lyw-lines');
    var gCoins = root.querySelector('.lyw-coins');
    var elMeta = root.querySelector('.lyw-meta');
    var elHint = root.querySelector('.lyw-hint');
    var elBen = root.querySelector('.lyw-name');
    var elBian = root.querySelector('.lyw-name-bian');
    var elArrow = root.querySelector('.lyw-arrow');
    var elNote = root.querySelector('.lyw-note');
    var elReset = root.querySelector('.lyw-reset');
    if (!svg || !gSlots || !gLines || !gCoins) return;

    var state = { sums: [], busy: false, done: false, queue: 0, faces: ['字', '背', '字'] };

    /* ---------- 铜钱 ---------- */
    function coinSVG(cx, face) {
      var grad = face === '字' ? 'url(#lywZi)' : 'url(#lywBei)';
      var ink = face === '字' ? '#8f743d' : '#7b6844';
      var h = 4.2, mark = '';
      if (face === '字') {
        var r = 3.5, dot = COIN_R - r;
        mark =
          '<circle cx="' + cx + '" cy="' + (COIN_Y - dot) + '" r=".62" fill="' + ink + '" opacity=".5"/>' +
          '<circle cx="' + cx + '" cy="' + (COIN_Y + dot) + '" r=".62" fill="' + ink + '" opacity=".5"/>' +
          '<circle cx="' + (cx - dot) + '" cy="' + COIN_Y + '" r=".62" fill="' + ink + '" opacity=".5"/>' +
          '<circle cx="' + (cx + dot) + '" cy="' + COIN_Y + '" r=".62" fill="' + ink + '" opacity=".5"/>';
      } else {
        mark =
          '<path d="M' + (cx - 4.8) + ' ' + (COIN_Y - 2) + ' h2.2 M' + (cx - 4.8) + ' ' + (COIN_Y + 2) + ' h2.2" ' +
          'stroke="' + ink + '" stroke-width=".95" stroke-linecap="round" fill="none" opacity=".6"/>' +
          '<path d="M' + (cx + 2.6) + ' ' + (COIN_Y - 2) + ' h2.2 M' + (cx + 2.6) + ' ' + (COIN_Y + 2) + ' h2.2" ' +
          'stroke="' + ink + '" stroke-width=".95" stroke-linecap="round" fill="none" opacity=".6"/>';
      }
      return '<g class="coin" data-face="' + face + '">' +
        '<circle cx="' + cx + '" cy="' + COIN_Y + '" r="' + COIN_R + '" fill="' + grad + '" stroke="#a58f5f" stroke-width=".6"/>' +
        '<circle cx="' + cx + '" cy="' + COIN_Y + '" r="' + (COIN_R - 1.4) + '" fill="none" stroke="#fff8e7" stroke-width=".4" opacity=".4"/>' +
        '<rect x="' + (cx - h / 2) + '" y="' + (COIN_Y - h / 2) + '" width="' + h + '" height="' + h + '" rx=".4" ' +
        'fill="#f8f3e7" stroke="' + ink + '" stroke-width=".55"/>' + mark + '</g>';
    }
    function paintCoins(faces) {
      var out = '';
      for (var i = 0; i < faces.length; i++) out += coinSVG(CX + (i - 1) * COIN_GAP, faces[i]);
      gCoins.innerHTML = out;
    }
    function coinsShift(dy) { gCoins.style.transform = 'translateY(' + dy + 'px)'; }

    /* ---------- 爻线 ---------- */
    function segs(y, yang, cls, geo) {
      var mid = (geo.x1 + geo.x2) / 2, gap = 4.4;
      var xs = yang
        ? [[geo.x1, geo.x2]]
        : [[geo.x1, mid - gap / 2], [mid + gap / 2, geo.x2]];
      var out = '';
      for (var i = 0; i < xs.length; i++) {
        out += '<line class="yl ' + cls + '" x1="' + xs[i][0] + '" y1="' + y +
          '" x2="' + xs[i][1] + '" y2="' + y + '"/>';
      }
      return out;
    }
    function buildSlots() {
      var out = '';
      for (var i = 0; i < COUNT; i++) {
        var y = rowY(i);
        out += '<line class="yl slot" x1="44" y1="' + y + '" x2="86" y2="' + y + '"/>';
      }
      gSlots.innerHTML = out;
    }
    function prepareRows() {
      var out = '';
      for (var i = 0; i < COUNT; i++) out += '<g class="row" data-i="' + i + '"></g>';
      gLines.innerHTML = out;
    }
    function revealRow(i, sum) {
      var g = gLines.querySelector('[data-i="' + i + '"]');
      if (!g) return;
      g.innerHTML = segs(rowY(i), isYang(sum), isMove(sum) ? 'mv' : 'st', GEO_S);
      g.classList.add('pop');
    }

    /* ---------- 排盘 ---------- */
    function keyOf(arr) {
      return arr.slice(0, 3).map(function (v) { return v ? 1 : 0; }).join('') +
        arr.slice(3, 6).map(function (v) { return v ? 1 : 0; }).join('');
    }
    function guaName(k) { return PALACE[k] || '—'; }

    function buildCast(sums) {
      var yang = [], mv = [], i;
      for (i = 0; i < sums.length; i++) { yang.push(isYang(sums[i])); mv.push(isMove(sums[i])); }
      var bY = [];
      for (i = 0; i < yang.length; i++) bY.push(mv[i] ? !yang[i] : yang[i]);
      var hasMv = false, pos = [];
      for (i = 0; i < mv.length; i++) {
        if (mv[i]) { hasMv = true; pos.push(YAO_POS[i]); }
      }
      return {
        yang: yang, mv: mv, hasMv: hasMv,
        ben: guaName(keyOf(yang)),
        bian: hasMv ? guaName(keyOf(bY)) : '',
        pos: pos
      };
    }

    function drawResult(c) {
      var out = '', geo = c.hasMv ? GEO_L : GEO_S;
      for (var i = 0; i < COUNT; i++) {
        var y = rowY(i), d = i * 32;
        out += '<g class="row fade" style="animation-delay:' + d + 'ms">' +
          segs(y, c.yang[i], c.mv[i] ? 'mv' : 'st', geo) + '</g>';
        if (c.hasMv) {
          var by = c.mv[i] ? !c.yang[i] : c.yang[i];
          out += '<g class="row fade" style="animation-delay:' + (d + 15) + 'ms">' +
            segs(y, by, 'st', GEO_R) + '</g>';
        }
      }
      gLines.innerHTML = out;
      gSlots.classList.add('hide');

      elBen.textContent = c.ben;
      elBen.setAttribute('x', c.hasMv ? '34' : '65');
      elBen.classList.remove('dim');

      elHint.classList.add('dim');
      if (c.hasMv) {
        elBian.textContent = c.bian;
        elBian.classList.remove('dim');
        elArrow.classList.remove('dim');
        elNote.setAttribute('y', HINT_RESULT);
        elNote.textContent = '动 ' + c.pos.join(' ') + ' · ' +
          (c.pos.length === 1 ? '一爻变' : c.pos.length + '爻变');
      } else {
        elBian.textContent = '';
        elBian.classList.add('dim');
        elArrow.classList.add('dim');
        elNote.setAttribute('y', HINT_RESULT);
        elNote.textContent = '静卦 · 六爻不动';
      }
      gCoins.classList.add('hide');
      setTimeout(function () { elNote.classList.remove('dim'); }, 150);
      setTimeout(function () { elReset.classList.remove('dim'); }, 250);
    }

    /* ---------- 重置 ---------- */
    function resetGame() {
      state.sums = []; state.busy = false; state.done = false; state.queue = 0;

      buildSlots();
      prepareRows();
      gSlots.classList.add('hide');
      gCoins.classList.remove('hide', 'spinning');
      paintCoins(state.faces);
      coinsShift(IDLE_SHIFT);

      var d = dayInfo(new Date());
      elMeta.textContent = d.label + '日 · 空' + d.kong.join('');

      elBen.classList.add('dim');
      elBian.classList.add('dim');
      elArrow.classList.add('dim');
      elBen.textContent = ''; elBian.textContent = ''; elNote.textContent = '';
      elNote.classList.add('dim');
      elReset.classList.add('dim');

      elHint.classList.remove('dim');
      elHint.setAttribute('y', HINT_IDLE);
      elHint.setAttribute('font-size', '10');
      elHint.textContent = '点 击 摇 卦';
    }

    function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

    /* ---------- 摇一爻 ---------- */
    function castOnce() {
      if (state.done) return;
      if (state.sums.length + (state.busy ? 1 : 0) + state.queue >= COUNT) return;
      if (state.busy) { state.queue++; return; }         // 连点排队，不丢输入
      state.busy = true;

      var first = state.sums.length === 0;
      if (first) {
        coinsShift(0);
        gSlots.classList.remove('hide');
        elHint.setAttribute('y', HINT_CAST);
        elHint.setAttribute('font-size', '8.6');
      }

      var startFlip = function () {
        gCoins.classList.add('spinning');
        var flip = setInterval(function () {
          var faces = [];
          for (var i = 0; i < 3; i++) faces.push(Math.random() < 0.5 ? '字' : '背');
          paintCoins(faces);
        }, 75);

        setTimeout(function () {
          clearInterval(flip);
          gCoins.classList.remove('spinning');

          var t = toss();
          paintCoins(t.coins);
          var coins = gCoins.querySelectorAll('.coin');
          for (var i = 0; i < coins.length; i++) {
            coins[i].style.animationDelay = (i * 40) + 'ms';
            coins[i].classList.add('land');
          }

          state.sums.push(t.sum);
          state.faces = t.coins;
          revealRow(state.sums.length - 1, t.sum);
          elHint.textContent = '第 ' + state.sums.length + ' 爻 · ' + labelOf(t.sum);
          state.busy = false;

          if (state.sums.length === COUNT) {
            state.done = true;
            state.queue = 0;
            setTimeout(function () { drawResult(buildCast(state.sums)); }, 380);
            return;
          }
          if (state.queue > 0) {
            state.queue--;
            setTimeout(castOnce, 16);
          }
        }, 460);
      };

      if (first) setTimeout(startFlip, 330); else startFlip();
    }

    /* ---------- 交互 ---------- */
    function inResetZone(evt) {
      var r = svg.getBoundingClientRect();
      if (!r.height) return false;
      return (evt.clientY - r.top) / r.height * 130 > 108;
    }
    function nudgeReset() {
      elReset.classList.remove('nudge');
      void elReset.getBoundingClientRect();
      elReset.classList.add('nudge');
    }

    root.addEventListener('click', function (e) {
      if (state.done) {
        if (inResetZone(e)) resetGame(); else nudgeReset();
        return;
      }
      castOnce();
    });
    root.addEventListener('keydown', function (e) {
      if (e.key !== ' ' && e.key !== 'Enter') return;
      e.preventDefault();
      if (state.done) resetGame(); else castOnce();
    });

    resetGame();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
  // 侧边栏是异步 DOM 时兜底（本站 pjax 关闭，仅作保险）
  document.addEventListener('pjax:complete', init);
})();
