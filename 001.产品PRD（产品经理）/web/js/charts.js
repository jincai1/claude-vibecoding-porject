/* 财务管家 — 图表模块（dataviz 规范：细标记、hairline 网格、直接标签、hover 层、表格视图） */

(function () {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs, text) {
    var node = document.createElementNS(NS, tag);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    if (text != null) node.textContent = text;
    return node;
  }

  function tooltip(show, html, x, y) {
    var tip = document.getElementById('tooltip');
    if (!show) { tip.hidden = true; return; }
    tip.innerHTML = html;
    tip.hidden = false;
    var w = tip.offsetWidth, h = tip.offsetHeight;
    tip.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, x - w / 2)) + 'px';
    tip.style.top = (y - h - 12 > 8 ? y - h - 12 : y + 16) + 'px';
  }

  function fmtMoney(v) {
    return v >= 10000 ? (v / 10000).toFixed(1).replace(/\.0$/, '') + '万' : String(Math.round(v));
  }

  /* ---------- 分类占比：排序横向条形图（>6 类对比优于饼图） ---------- */
  function renderCategory(container, breakdown, total) {
    container.innerHTML = '';
    if (!breakdown.length) { container.parentElement.querySelector('.empty') && (container.parentElement.querySelector('.empty').hidden = false); return; }

    var W = container.clientWidth || 360;
    var rowH = 34, padL = 4, padR = 70;
    var H = breakdown.length * rowH + 8;
    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', height: H });
    container.appendChild(svg);

    var max = breakdown[0].total;
    breakdown.forEach(function (b, i) {
      var y = 4 + i * rowH;
      var barW = Math.max(3, (b.total / max) * (W - padL - padR));
      var row = el('g', { class: 'cat-bar', tabindex: '0', role: 'img', 'aria-label': b.name + ' ' + b.total.toFixed(2) + ' 元' });
      var name = el('text', { x: padL + 2, y: y + 20, 'font-size': '12', style: 'fill:var(--text-secondary)' }, (FKStore.EXPENSE_CATEGORIES.concat(FKStore.INCOME_CATEGORIES).find(function (c) { return c.id === b.category; }) || {}).name || b.category);
      var bar = el('rect', { x: padL, y: y + 8, width: 0, height: 12, rx: 4, style: 'fill:var(--series-1)' });
      row.appendChild(name);
      row.appendChild(bar);
      var pct = el('text', { x: W - 6, y: y + 20, 'text-anchor': 'end', 'font-size': '12', 'font-weight': '600', style: 'fill:var(--text-primary)' }, (b.total / total * 100).toFixed(1) + '%');
      row.appendChild(pct);

      row.addEventListener('mouseenter', function (e) {
        tooltip(true, '<b>' + name.textContent + '</b><br>¥' + b.total.toFixed(2) + ' · ' + (b.total / total * 100).toFixed(1) + '%', e.clientX, e.clientY);
        bar.setAttribute('width', barW);
      });
      row.addEventListener('mousemove', function (e) { tooltip(true, '<b>' + name.textContent + '</b><br>¥' + b.total.toFixed(2) + ' · ' + (b.total / total * 100).toFixed(1) + '%', e.clientX, e.clientY); });
      row.addEventListener('mouseleave', function () { tooltip(false); });
      row.addEventListener('focus', function () { bar.setAttribute('width', barW); });
      row.addEventListener('blur', function () { bar.setAttribute('width', 0); });

      // animate in
      (function (bw) {
        var t0 = null;
        function step(ts) {
          if (!t0) t0 = ts;
          var p = Math.min(1, (ts - t0) / 350);
          bar.setAttribute('width', bw * (1 - Math.pow(1 - p, 3)));
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      })(barW);

      svg.appendChild(row);
    });
    return svg;
  }

  /* ---------- 趋势：双折线（单轴禁止双轴，两种收入/支出可同轴比较） ---------- */
  function renderTrend(container, months) {
    container.innerHTML = '';
    var W = container.clientWidth || 340, H = 220;
    var padL = 8, padR = 30, padT = 14, padB = 26;
    var plotW = W - padL - padR, plotH = H - padT - padB;

    var inc = months.map(function (mo) { return mo.income; });
    var exp = months.map(function (mo) { return mo.expense; });
    var all = inc.concat(exp);
    var max = Math.max.apply(null, all.concat([1]));
    var top = Math.ceil(max / 5000) * 5000 || 5000;

    var svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, width: '100%', height: H });
    container.appendChild(svg);

    function xAt(i) { return padL + (i / (months.length - 1)) * plotW; }
    function yAt(v) { return padT + plotH - (v / top) * plotH; }

    // hairline gridlines (y ticks)
    var ticks = top / 5000 >= 1 ? 4 : 2;
    for (var g = 0; g <= ticks; g++) {
      var v = (top / ticks) * g;
      svg.appendChild(el('line', { x1: padL, y1: yAt(v), x2: W - padR, y2: yAt(v), stroke: 'var(--gridline)', 'stroke-width': '1' }));
      svg.appendChild(el('text', { x: padL - 2, y: yAt(v) + 3, 'text-anchor': 'end', 'font-size': '9', style: 'fill:var(--text-secondary)' }, v >= 10000 ? (v / 10000) + '万' : String(v)));
    }

    // x labels
    months.forEach(function (mo, i) {
      if (months.length <= 4 || i % 2 === 0 || i === months.length - 1) {
        svg.appendChild(el('text', { x: xAt(i), y: H - 8, 'text-anchor': 'middle', 'font-size': '9', style: 'fill:var(--text-secondary)' }, (mo.m + 1) + '月'));
      }
    });

    function pathOf(values) {
      return months.map(function (mo, i) {
        return (i === 0 ? 'M' : 'L') + xAt(i).toFixed(1) + ' ' + yAt(values[i]).toFixed(1);
      }).join(' ');
    }

    var lineIncome = el('path', { d: pathOf(inc), fill: 'none', stroke: 'var(--series-income)', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    var lineExpense = el('path', { d: pathOf(exp), fill: 'none', stroke: 'var(--series-expense)', 'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    svg.appendChild(lineExpense);
    svg.appendChild(lineIncome);

    // markers ≥8px with 2px surface ring
    var markers = [];
    months.forEach(function (mo, i) {
      [[inc[i], 'var(--series-income)'], [exp[i], 'var(--series-expense)']].forEach(function (pair, k) {
        var dot = el('circle', { cx: xAt(i), cy: yAt(pair[0]), r: 4.5, style: 'stroke:var(--surface-1)' });
        dot.style.fill = pair[1];
        dot.style.strokeWidth = '2';
        dot.style.cursor = 'pointer';
        dot.addEventListener('mouseenter', function (e) {
          tooltip(true, '<b>' + (k === 0 ? '收入' : '支出') + ' ' + (mo.m + 1) + '月</b><br>¥' + pair[0].toFixed(2), e.clientX, e.clientY);
          dot.setAttribute('r', 6.5);
        });
        dot.addEventListener('mousemove', function (e) { tooltip(true, '<b>' + (k === 0 ? '收入' : '支出') + ' ' + (mo.m + 1) + '月</b><br>¥' + pair[0].toFixed(2), e.clientX, e.clientY); });
        dot.addEventListener('mouseleave', function () { tooltip(false); dot.setAttribute('r', 4.5); });
        svg.appendChild(dot);
        markers.push(dot);
      });
    });

    // direct labels at line ends
    var lastX = xAt(months.length - 1);
    svg.appendChild(el('text', { x: lastX + 6, y: yAt(inc[inc.length - 1]) - 4, 'font-size': '10', style: 'fill:var(--series-income)' }, '收入'));
    svg.appendChild(el('text', { x: lastX + 6, y: yAt(exp[exp.length - 1]) + 12, 'font-size': '10', style: 'fill:var(--series-expense)' }, '支出'));

    return svg;
  }

  window.FKCharts = {
    renderCategory: renderCategory,
    renderTrend: renderTrend,
    tooltip: tooltip,
    fmtMoney: fmtMoney
  };
})();
