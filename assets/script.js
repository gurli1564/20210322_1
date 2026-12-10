(() => {
  'use strict';

  /* ---------- Mobile menu ---------- */
  const toggle = document.getElementById('menuToggle');
  const nav = document.getElementById('nav');
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    nav.classList.toggle('is-open', open);
  };
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  /* ---------- Report tabs ---------- */
  const tabs = Array.from(document.querySelectorAll('.tab'));
  const activate = (tab, focus) => {
    tabs.forEach((t) => {
      const on = t === tab;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      panel.hidden = !on;
      panel.classList.toggle('is-active', on);
    });
    if (focus) tab.focus();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => activate(tab));
    tab.addEventListener('keydown', (e) => {
      const next = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (next === undefined) return;
      e.preventDefault();
      activate(tabs[(next + tabs.length) % tabs.length], true);
    });
  });

  /* ---------- Mileage checker (all computed in the browser) ---------- */
  const DAY = 86400000;
  const HIGH_PACE_KM_PER_YEAR = 40000; // rough guide, only for spans of 30+ days
  const MIN_SPAN_DAYS = 30;

  const rowsEl = document.getElementById('kmRows');
  const summaryEl = document.getElementById('kmSummary');
  const chartEl = document.getElementById('kmChart');
  const tableEl = document.getElementById('kmTable');
  const tbodyEl = tableEl.querySelector('tbody');
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const EXAMPLE = [
    ['2019-03-10', 12300],
    ['2020-04-02', 25800],
    ['2021-05-15', 39900],
    ['2022-06-01', 31000],
    ['2023-07-20', 52500],
  ];

  const fmtKm = (n) => `${Math.round(n).toLocaleString('ko-KR')}km`;
  const fmtDate = (t) => new Date(t).toISOString().slice(0, 10).replace(/-/g, '.');
  const fmtSpan = (days) => (days < 60 ? `${Math.round(days)}일` : `약 ${Math.round(days / 30.4)}개월`);

  const addRow = (date = '', km = '') => {
    const li = document.createElement('li');
    li.className = 'km-row';

    const d = document.createElement('input');
    d.type = 'date';
    d.className = 'r-date';
    d.value = date;
    d.setAttribute('aria-label', '기록 날짜');

    const k = document.createElement('input');
    k.type = 'number';
    k.className = 'r-km';
    k.min = '0';
    k.step = '1';
    k.inputMode = 'numeric';
    k.placeholder = '주행거리(km)';
    k.value = km;
    k.setAttribute('aria-label', '주행거리(km)');

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'row-del';
    del.textContent = '×';
    del.setAttribute('aria-label', '이 기록 삭제');
    del.addEventListener('click', () => {
      li.remove();
      if (!rowsEl.children.length) addRow();
      compute();
    });

    li.append(d, k, del);
    rowsEl.append(li);
    return li;
  };

  const readRecords = () => {
    const out = [];
    rowsEl.querySelectorAll('.km-row').forEach((li) => {
      const date = li.querySelector('.r-date').value;
      const kmRaw = li.querySelector('.r-km').value;
      if (!date || kmRaw === '') return;
      const t = Date.parse(`${date}T00:00:00Z`);
      const km = Number(kmRaw);
      if (Number.isFinite(t) && Number.isFinite(km) && km >= 0) out.push({ t, km });
    });
    return out.sort((a, b) => a.t - b.t);
  };

  const svg = (name, attrs = {}, text) => {
    const el = document.createElementNS(SVG_NS, name);
    Object.entries(attrs).forEach(([key, v]) => el.setAttribute(key, String(v)));
    if (text !== undefined) el.textContent = text;
    return el;
  };

  const drawChart = (recs, reversalAt) => {
    chartEl.replaceChildren();
    if (recs.length < 2) return;
    const W = 360, H = 200, L = 52, R = 16, T = 16, B = 30;
    const t0 = recs[0].t, t1 = recs[recs.length - 1].t;
    const maxKm = Math.max(...recs.map((r) => r.km)) * 1.1 || 1;
    const x = (t) => (t1 === t0 ? (L + W - R) / 2 : L + ((t - t0) / (t1 - t0)) * (W - L - R));
    const y = (km) => T + (1 - km / maxKm) * (H - T - B);

    [0, 0.5, 1].forEach((f) => {
      const yy = T + f * (H - T - B);
      chartEl.append(svg('line', { x1: L, x2: W - R, y1: yy, y2: yy, stroke: '#E3E8EF' }));
      chartEl.append(svg('text', { x: L - 6, y: yy + 4, 'text-anchor': 'end', 'font-size': 10, fill: '#6B7787' },
        Math.round(maxKm * (1 - f)).toLocaleString('ko-KR')));
    });
    chartEl.append(svg('text', { x: L, y: H - 8, 'text-anchor': 'start', 'font-size': 10, fill: '#6B7787' }, fmtDate(t0)));
    chartEl.append(svg('text', { x: W - R, y: H - 8, 'text-anchor': 'end', 'font-size': 10, fill: '#6B7787' }, fmtDate(t1)));

    chartEl.append(svg('polyline', {
      points: recs.map((r) => `${x(r.t).toFixed(1)},${y(r.km).toFixed(1)}`).join(' '),
      fill: 'none', stroke: '#0E1A2B', 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round',
    }));
    recs.forEach((r, i) => {
      const bad = reversalAt.has(i);
      chartEl.append(svg('circle', { cx: x(r.t).toFixed(1), cy: y(r.km).toFixed(1), r: bad ? 6 : 4, fill: bad ? '#F04438' : '#0E1A2B' }));
    });
  };

  const setSummary = (text, level) => {
    summaryEl.textContent = text;
    summaryEl.className = `km-summary${level ? ` is-${level}` : ''}`;
  };

  const cell = (tr, text) => {
    const td = document.createElement('td');
    td.textContent = text;
    tr.append(td);
    return td;
  };

  function compute() {
    const recs = readRecords();
    tbodyEl.replaceChildren();
    tableEl.hidden = true;

    if (recs.length < 2) {
      drawChart(recs, new Set());
      setSummary('날짜와 주행거리 기록을 2개 이상 입력하면 점검 결과가 나와요.');
      return;
    }

    let reversals = 0;
    let fast = 0;
    const reversalAt = new Set();

    for (let i = 1; i < recs.length; i += 1) {
      const a = recs[i - 1], b = recs[i];
      const days = (b.t - a.t) / DAY;
      const delta = b.km - a.km;
      const pace = days >= MIN_SPAN_DAYS ? (delta / days) * 365 : null;

      let label = '정상', cls = '';
      if (delta < 0) { label = '역전'; cls = 'verdict-bad'; reversals += 1; reversalAt.add(i); }
      else if (pace !== null && pace > HIGH_PACE_KM_PER_YEAR) { label = '빠름'; cls = 'verdict-warn'; fast += 1; }

      const tr = document.createElement('tr');
      cell(tr, `${fmtDate(a.t)} → ${fmtDate(b.t)}`);
      cell(tr, days === 0 ? '같은 날' : fmtSpan(days));
      cell(tr, `${delta > 0 ? '+' : ''}${Math.round(delta).toLocaleString('ko-KR')}km`);
      cell(tr, pace === null ? '-' : fmtKm(pace));
      const v = cell(tr, '');
      const badge = document.createElement('span');
      badge.className = `verdict ${cls}`.trim();
      badge.textContent = label;
      v.append(badge);
      tbodyEl.append(tr);
    }
    tableEl.hidden = false;
    drawChart(recs, reversalAt);

    const spanDays = (recs[recs.length - 1].t - recs[0].t) / DAY;
    const avg = spanDays >= 180 ? ` 전체 평균은 연 ${fmtKm(((recs[recs.length - 1].km - recs[0].km) / spanDays) * 365)} 수준이에요.` : '';

    if (reversals) {
      setSummary(`주행거리가 줄어든 구간이 ${reversals}곳 있어요. 판매자에게 정비 내역 등 근거 서류를 요청해 보세요.${avg}`, 'bad');
    } else if (fast) {
      setSummary(`짧은 기간에 주행량이 지나치게 많은 구간이 ${fast}곳 있어요. 기록의 날짜와 수치가 맞는지 확인해 보세요.${avg}`, 'warn');
    } else {
      setSummary(`입력한 기록에서는 줄어든 구간이 보이지 않아요. 기록이 적으면 놓칠 수 있으니 가능한 한 많이 입력해 보세요.${avg}`, 'ok');
    }
  }

  const resetRows = (data = []) => {
    rowsEl.replaceChildren();
    (data.length ? data : [['', ''], ['', '']]).forEach(([d, k]) => addRow(d, k));
    compute();
  };

  rowsEl.addEventListener('input', compute);
  document.getElementById('kmAdd').addEventListener('click', () => {
    addRow().querySelector('.r-date').focus();
  });
  document.getElementById('kmExample').addEventListener('click', () => resetRows(EXAMPLE));
  document.getElementById('kmClear').addEventListener('click', () => resetRows());
  document.getElementById('kmForm').addEventListener('submit', (e) => e.preventDefault());
  resetRows();

  /* ---------- Checklist (progress kept in this browser only) ---------- */
  const STORE_KEY = 'malgeuncha-checklist-v1';
  const boxes = Array.from(document.querySelectorAll('#checklistForm input[type="checkbox"]'));
  const progressText = document.getElementById('clProgressText');
  const bar = document.getElementById('clBar');

  const load = () => {
    try { return new Set(JSON.parse(localStorage.getItem(STORE_KEY) || '[]')); } catch { return new Set(); }
  };
  const save = () => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(boxes.filter((b) => b.checked).map((b) => b.dataset.id)));
    } catch { /* storage unavailable: keep working without saving */ }
  };
  const refresh = () => {
    const done = boxes.filter((b) => b.checked).length;
    progressText.textContent = `${done} / ${boxes.length} 완료`;
    bar.style.width = `${(done / boxes.length) * 100}%`;
  };

  const saved = load();
  boxes.forEach((b) => {
    b.checked = saved.has(b.dataset.id);
    b.addEventListener('change', () => { save(); refresh(); });
  });
  document.getElementById('clReset').addEventListener('click', () => {
    boxes.forEach((b) => { b.checked = false; });
    save();
    refresh();
  });
  refresh();
})();
