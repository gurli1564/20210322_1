(() => {
  'use strict';

  const E = window.MalgeunEngine;
  const form = document.getElementById('plateForm');
  const section = document.getElementById('plate-report');
  const root = document.getElementById('rpRoot');
  if (!E || !form || !section || !root) return;

  const { el, svg, STATUS } = E;
  const PLATE = /^\d{2,3}\s?[가-힣]\s?\d{4}$/;
  const LIGHT = '#EEF2F6';

  /* ------------------------------------------------------------------
   * Data source.
   * With no backend configured, the report is built from EXAMPLES and is
   * labelled as an example everywhere. To use real data, define
   * window.MALGEUN_API_URL before this script loads; it must answer
   * GET <url>?plate=12가3456 with JSON shaped like an EXAMPLES entry
   * (see CLAUDE.md). `perf: null` means the car has no inspection record.
   * ------------------------------------------------------------------ */
  const EXAMPLES = {
    inspected: {
      label: '성능기록부 있는 차',
      vehicle: {
        name: '예시 세단 2.0 터보', grade: '가상 모델 · 프리미엄',
        year: 2019, km: 48200, fuel: '가솔린', displacement: '1,998cc',
        transmission: '자동 8단', drive: '전륜구동', color: '은색', firstRegistered: '2019.06',
      },
      perf: { 'quarter-r': '판금·용접', trunk: '판금·용접', rad: '판금·용접' },
      repairs: [
        { panel: 'door-fl', type: '판금·도색', date: '2021-03-12', cost: 85 },
        { panel: 'fender-l', type: '교환', date: '2021-03-12', cost: 120 },
        { panel: 'quarter-r', type: '판금·도색', date: '2022-07-04', cost: 60 },
        { panel: 'trunk', type: '교환', date: '2020-11-23', cost: 95 },
      ],
      special: { total: false, flood: false, theft: false, rental: false },
      owners: [
        { date: '2019-06-20', type: '신규 등록' },
        { date: '2022-03-15', type: '소유자 변경' },
      ],
      maintenance: [
        { date: '2024-08-14', km: 47100, item: '엔진오일 교환' },
        { date: '2023-09-02', km: 38900, item: '브레이크 패드 교환' },
        { date: '2022-11-20', km: 29800, item: '엔진오일 교환' },
        { date: '2021-05-03', km: 17600, item: '리콜 점검 입고' },
        { date: '2020-04-18', km: 9800, item: '엔진오일 교환' },
      ],
      price: {
        asking: 2390, low: 2150, high: 2520,
        trend: [2780, 2740, 2700, 2650, 2610, 2580, 2540, 2500, 2470, 2440, 2410, 2390],
      },
    },
    private: {
      label: '성능기록부 없는 개인 차',
      vehicle: {
        name: '예시 소형 SUV 1.6 (개인 거래)', grade: '가상 모델',
        year: 2018, km: 61500, fuel: '디젤', displacement: '1,598cc',
        transmission: '자동 7단', drive: '전륜구동', color: '흰색', firstRegistered: '2018.09',
      },
      perf: null,
      repairs: [{ panel: 'door-rl', type: '판금·도색', date: '2022-02-10', cost: 55 }],
      special: { total: false, flood: false, theft: false, rental: true },
      owners: [
        { date: '2018-09-05', type: '신규 등록' },
        { date: '2020-12-01', type: '소유자 변경' },
        { date: '2023-06-18', type: '소유자 변경' },
      ],
      maintenance: [],
      price: null,
    },
  };

  const validate = (d) => {
    const ok = d && typeof d === 'object' && d.vehicle && typeof d.vehicle === 'object'
      && 'perf' in d && (d.perf === null || typeof d.perf === 'object') && Array.isArray(d.repairs);
    if (!ok) throw new Error('응답 형식이 올바르지 않아요');
    return {
      ...d,
      maintenance: Array.isArray(d.maintenance) ? d.maintenance : [],
      owners: Array.isArray(d.owners) ? d.owners : [],
      special: d.special && typeof d.special === 'object' ? d.special : null,
      price: d.price && Array.isArray(d.price.trend) ? d.price : null,
    };
  };

  const fetchReport = async (plate, variant, token, kind) => {
    const api = window.MALGEUN_API_URL;
    if (!api) return { ...EXAMPLES[variant], isExample: true };
    const headers = { Accept: 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${api}?plate=${encodeURIComponent(plate)}&kind=${encodeURIComponent(kind || 'private')}`, { headers });
    if (!res.ok) throw new Error(`조회 서버가 ${res.status} 응답을 보냈어요`);
    return { ...validate(await res.json()), isExample: false };
  };

  /* ---------- helpers ---------- */
  const won = (n) => `${Number(n).toLocaleString('ko-KR')}만원`;
  const chip = (cls, text) => el('span', { class: `rp-chip ${cls}`, text });
  const card = (title, ...kids) => el('section', { class: 'rp-card' }, el('h3', { class: 'rp-title', text: title }), ...kids);
  const dateText = (d) => (d ? d.replace(/-/g, '.') : '날짜 미상');

  const carSide = () => {
    const s = svg('svg', { viewBox: '0 0 160 64', class: 'rp-car', 'aria-hidden': 'true' });
    s.append(
      svg('path', { d: 'M8 46 C8 38 14 34 24 32 L44 18 C48 15 52 14 58 14 L104 14 C112 14 118 17 124 24 L138 32 C148 34 152 38 152 46 L152 50 L8 50 Z', fill: '#DDE4EC' }),
      svg('path', { d: 'M48 20 L60 18 L76 18 L76 32 L36 32 Z', fill: '#F7F9FB' }),
      svg('path', { d: 'M82 18 L104 18 C109 18 113 20 117 25 L122 32 L82 32 Z', fill: '#F7F9FB' }),
      svg('circle', { cx: 38, cy: 50, r: 10, fill: '#2B3645' }),
      svg('circle', { cx: 122, cy: 50, r: 10, fill: '#2B3645' }),
      svg('circle', { cx: 38, cy: 50, r: 4, fill: '#C9D2DE' }),
      svg('circle', { cx: 122, cy: 50, r: 4, fill: '#C9D2DE' }),
    );
    return s;
  };

  /* ---------- diagram colour modes ---------- */
  const MODES = {
    result: {
      label: '비교 결과',
      paint: (r) => ({ fill: STATUS[r.status].color, label: STATUS[r.status].label }),
      legend: ['match', 'mismatch', 'typediff', 'unins'].map((k) => [STATUS[k].color, STATUS[k].label]),
    },
    perf: {
      label: '성능점검기록부',
      paint: (r) => ({ fill: { '판금·용접': '#F04438', 교환: '#3B82F6', 부식: '#FFD166' }[r.mark] || LIGHT, label: r.mark || '기록 없음' }),
      legend: [['#F04438', '판금·용접'], ['#3B82F6', '교환'], ['#FFD166', '부식']],
    },
    repair: {
      label: '보험 수리 이력',
      paint: (r) => {
        const t = r.types;
        if (!t.length) return { fill: LIGHT, label: '이력 없음' };
        if (t.length > 1) return { fill: '#8B5CF6', label: t.join('·') };
        return { fill: t[0] === '교환' ? '#3B82F6' : '#F04438', label: t[0] };
      },
      legend: [['#F04438', '판금·도색'], ['#3B82F6', '교환'], ['#8B5CF6', '둘 다']],
    },
  };

  const legendList = (items) => {
    const ul = el('ul', { class: 'diag-legend diag-legend-row' });
    items.forEach(([color, text]) => {
      const sw = el('i', { class: 'swatch' });
      sw.style.background = color;
      ul.append(el('li', {}, sw, el('span', { text })));
    });
    return ul;
  };

  /* ---------- four-view diagram: left side, top, underside, right side ---------- */
  // Each panel appears in exactly one view. Side-view coordinates are in carSide() space.
  const SIDE_SPOTS = { fender: [24, 36], 'door-f': [62, 36], 'door-r': [96, 36], quarter: [130, 36], sill: [80, 52], pillar: [52, 22], wheelhouse: [40, 48] };
  const SIDE_IDS = (sfx) => ({ fender: `fender-${sfx}`, 'door-f': `door-f${sfx}`, 'door-r': `door-r${sfx}`, quarter: `quarter-${sfx}`, sill: `sill-${sfx}`, pillar: `pillar-${sfx}`, wheelhouse: `wheelhouse-${sfx}` });
  const TOP_SPOTS = { rad: [150, 16], hood: [150, 32], roof: [150, 70], trunk: [150, 110] };
  const UNDER_SPOTS = { 'front-panel': [250, 16], cross: [250, 36], 'member-l': [236, 28], 'member-r': [264, 28], 'rear-panel': [250, 122], 'trunk-floor': [250, 106] };

  const fourView = (results, paint) => {
    const s = svg('svg', { viewBox: '0 0 400 152', class: 'rp-4view', role: 'img', 'aria-label': '차량 4면 도면: 좌측면, 상단, 하부·골격, 우측면. 색 점이 기록이 있는 부위입니다.' });
    const byId = Object.fromEntries(results.map((r) => [r.id, r]));
    const used = [];

    const addDot = (parent, id, x, y, r) => {
      const res = byId[id];
      if (!res) return;
      const p = paint(res);
      if (!p.fill || p.fill === LIGHT) return;
      const c = svg('circle', { cx: x, cy: y, r, fill: p.fill, stroke: '#fff', 'stroke-width': r * 0.3 });
      const t = svg('title');
      t.textContent = `${res.name}: ${p.label}`;
      c.append(t);
      parent.append(c);
      used.push(id);
    };

    // side silhouettes (front on the left for the left side, mirrored for the right)
    [['l', 6, 1, 0], ['r', 394, -1, 300]].forEach(([sfx, tx, sx]) => {
      const g = svg('g', { transform: `translate(${tx} 46) scale(${0.56 * sx} 0.56)` });
      const body = carSide();
      Array.from(body.childNodes).forEach((n) => g.append(n));
      const ids = SIDE_IDS(sfx);
      Object.entries(SIDE_SPOTS).forEach(([k, [x, y]]) => addDot(g, ids[k], x, y, 10));
      s.append(g);
    });

    // top & underside outlines
    const outline = (x0, under) => {
      const o = svg('g', { fill: 'none', stroke: '#C9D2DE', 'stroke-width': 1.5 });
      o.append(svg('rect', { x: x0 + 28, y: 8, width: 44, height: 120, rx: 18, fill: '#F7F9FB' }));
      if (!under) {
        o.append(svg('rect', { x: x0 + 34, y: 50, width: 32, height: 40, rx: 6 }));
        o.append(svg('line', { x1: x0 + 30, x2: x0 + 70, y1: 46, y2: 46 }));
        o.append(svg('line', { x1: x0 + 30, x2: x0 + 70, y1: 94, y2: 94 }));
      } else {
        o.append(svg('rect', { x: x0 + 22, y: 24, width: 8, height: 22, rx: 3, fill: '#E3E8EF' }));
        o.append(svg('rect', { x: x0 + 70, y: 24, width: 8, height: 22, rx: 3, fill: '#E3E8EF' }));
        o.append(svg('rect', { x: x0 + 22, y: 92, width: 8, height: 22, rx: 3, fill: '#E3E8EF' }));
        o.append(svg('rect', { x: x0 + 70, y: 92, width: 8, height: 22, rx: 3, fill: '#E3E8EF' }));
        o.append(svg('line', { x1: x0 + 32, x2: x0 + 68, y1: 36, y2: 36 }));
        o.append(svg('line', { x1: x0 + 32, x2: x0 + 68, y1: 104, y2: 104 }));
        o.append(svg('line', { x1: x0 + 50, x2: x0 + 50, y1: 36, y2: 104 }));
      }
      return o;
    };
    s.append(outline(100, false), outline(200, true));
    const top = svg('g'); const under = svg('g');
    Object.entries(TOP_SPOTS).forEach(([id, [x, y]]) => addDot(top, id, x, y, 6));
    Object.entries(UNDER_SPOTS).forEach(([id, [x, y]]) => addDot(under, id, x, y, 6));
    s.append(top, under);

    [['좌측면', 50], ['상단', 150], ['하부·골격', 250], ['우측면', 350]].forEach(([txt, x]) => {
      const t = svg('text', { x, y: 146, 'text-anchor': 'middle', 'font-size': 11, fill: '#6B7787' });
      t.textContent = txt;
      s.append(t);
    });
    return { node: s, count: used.length };
  };

  /* ---------- price chart ---------- */
  const priceChart = (trend) => {
    const W = 320, H = 130, L = 44, R = 10, T = 12, B = 22;
    const min = Math.min(...trend), max = Math.max(...trend);
    const lo = Math.floor((min - 40) / 50) * 50, hi = Math.ceil((max + 40) / 50) * 50;
    const x = (i) => L + (i / (trend.length - 1)) * (W - L - R);
    const y = (v) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
    const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'rp-chart', role: 'img', 'aria-label': '최근 12개월 가격 추이 예시 그래프' });
    [lo, (lo + hi) / 2, hi].forEach((v) => {
      s.append(svg('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), stroke: '#E3E8EF' }));
      const t = svg('text', { x: L - 6, y: y(v) + 3, 'text-anchor': 'end', 'font-size': 9, fill: '#6B7787' });
      t.textContent = Math.round(v).toLocaleString('ko-KR');
      s.append(t);
    });
    s.append(svg('polyline', { points: trend.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' '), fill: 'none', stroke: '#F04438', 'stroke-width': 2.2, 'stroke-linejoin': 'round' }));
    s.append(svg('circle', { cx: x(trend.length - 1), cy: y(trend[trend.length - 1]), r: 4, fill: '#F04438' }));
    [['12개월 전', L, 'start'], ['현재', W - R, 'end']].forEach(([txt, xx, anchor]) => {
      const t = svg('text', { x: xx, y: H - 6, 'text-anchor': anchor, 'font-size': 9, fill: '#6B7787' });
      t.textContent = txt;
      s.append(t);
    });
    return s;
  };

  /* ---------- report ---------- */
  const buildReport = (data, plate, ctx) => {
    const v = data.vehicle;
    const noPerf = data.perf === null;
    const results = E.analyse({ perf: data.perf, repairs: data.repairs });
    const counts = {};
    Object.keys(STATUS).forEach((k) => { counts[k] = 0; });
    results.forEach((r) => { counts[r.status] += 1; });
    const op = E.opinion(counts, data.repairs.length, noPerf);
    const attention = counts.mismatch + counts.typediff + counts.unins;
    const frag = document.createDocumentFragment();

    // 1) example banner (+ switch between the two example kinds)
    if (data.isExample) {
      const switcher = el('div', { class: 'rp-switch', role: 'group', 'aria-label': '예시 종류' });
      Object.entries(EXAMPLES).forEach(([key, ex]) => {
        const b = el('button', { type: 'button', 'aria-pressed': String(ctx.variant === key), text: ex.label });
        b.addEventListener('click', () => ctx.setVariant(key));
        switcher.append(b);
      });
      frag.append(el('div', { class: 'rp-banner' },
        el('strong', { text: '예시 리포트 · 실제 조회 결과가 아니에요' }),
        el('span', { text: `입력하신 번호(${plate})의 차량 정보가 아니라 화면 구성을 보여 드리는 가상의 데이터입니다.` }),
        switcher));
    }

    // 2) vehicle header
    const meta = [v.year ? `${v.year}년형` : '', v.km ? `${Number(v.km).toLocaleString('ko-KR')}km` : '', v.fuel].filter(Boolean).join(' · ');
    const badges = el('div', { class: 'rp-badges' }, el('span', { class: 'rp-plate', text: data.isExample ? `입력 번호 ${plate}` : plate }));
    if (noPerf) badges.append(el('span', { class: 'rp-noperf-badge', text: '성능기록부 없음' }));
    frag.append(el('section', { class: 'rp-card rp-head' },
      el('div', {}, badges, el('h3', { class: 'rp-name', text: v.name || '차량' }), el('p', { class: 'rp-meta', text: meta }), v.grade ? el('p', { class: 'rp-meta', text: v.grade }) : ''),
      carSide()));

    // 3) verdict
    const verdict = el('section', { class: `rp-card rp-verdict rp-verdict-${op.level}` });
    verdict.append(el('div', { class: 'rp-verdict-top' },
      el('span', { class: 'rp-warn-icon', 'aria-hidden': 'true', text: op.level === 'ok' ? '✓' : '!' }),
      el('div', {},
        el('h3', { class: 'rp-verdict-title', text: noPerf ? '성능기록부 없음' : (attention ? `확인이 필요한 부위 ${attention}곳` : '기록에서 차이가 보이지 않아요') }),
        el('p', { class: 'rp-meta', text: noPerf ? '개인 거래 등으로 점검기록부가 없어 보험 수리 이력만 보여 드려요.' : op.title }))));
    const list = el('ul', { class: 'rp-findings' });
    if (noPerf) {
      const rows = results.filter((r) => r.status === 'repaironly');
      if (!rows.length) list.append(el('li', { class: 'rp-empty', text: '보험 수리 이력도 없어요. 기록이 없다고 해서 문제가 없다는 뜻은 아니에요.' }));
      rows.forEach((r) => list.append(el('li', { class: 'rp-find rp-find-warn' }, el('strong', { text: `${r.name}${r.group === '주요골격' ? ' · 골격' : ''}` }), el('small', { text: E.findingText(r) }))));
      verdict.append(list);
    } else {
      const tabs = el('div', { class: 'rp-tabs', role: 'group', 'aria-label': '비교 결과 필터' });
      const draw = (key) => {
        list.replaceChildren();
        const rows = results.filter((r) => r.status !== 'ok' && (key === 'all'
          || (key === 'mismatch' && r.status === 'mismatch')
          || (key === 'check' && (r.status === 'typediff' || r.status === 'unins'))
          || (key === 'match' && r.status === 'match')));
        if (!rows.length) list.append(el('li', { class: 'rp-empty', text: '해당하는 부위가 없어요.' }));
        rows.forEach((r) => {
          const cls = r.status === 'mismatch' ? 'bad' : (r.status === 'match' ? 'ok' : 'warn');
          list.append(el('li', { class: `rp-find rp-find-${cls}` }, el('strong', { text: `${r.name}${r.group === '주요골격' ? ' · 골격' : ''}` }), el('small', { text: E.findingText(r) })));
        });
        tabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.key === key)));
      };
      [['all', '전체'], ['mismatch', '불일치'], ['check', '확인 필요'], ['match', '일치']].forEach(([key, label]) => {
        const b = el('button', { type: 'button', 'data-key': key, 'aria-pressed': 'false', text: label });
        b.addEventListener('click', () => draw(key));
        tabs.append(b);
      });
      verdict.append(tabs, list);
      draw('all');
    }
    frag.append(verdict);

    // 4) orange alert
    if (noPerf || counts.mismatch) {
      frag.append(el('details', { class: 'rp-alert', open: '' },
        el('summary', { text: noPerf ? '성능기록부가 없어 기록 간 불일치를 확인할 수 없어요' : `성능점검기록부와 보험 수리 이력이 다른 부위 ${counts.mismatch}곳` }),
        el('p', { text: op.body })));
    }

    // 5) four-view diagram
    const diagBox = el('div', { class: 'rp-diag' });
    const modeKeys = noPerf ? ['repair'] : ['result', 'perf', 'repair'];
    const modeTabs = modeKeys.length > 1 ? el('div', { class: 'rp-tabs', role: 'group', 'aria-label': '도면 보기 방식' }) : null;
    const drawDiag = (mode) => {
      const fv = fourView(results, MODES[mode].paint);
      diagBox.replaceChildren(fv.node, legendList(MODES[mode].legend),
        el('p', { class: 'rp-sub', text: fv.count ? `색 점 ${fv.count}곳 · 점이 없는 부위는 해당 기록이 없는 곳이에요.` : '표시할 기록이 없어요.' }));
      if (modeTabs) modeTabs.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.key === mode)));
    };
    if (modeTabs) {
      modeKeys.forEach((key) => {
        const b = el('button', { type: 'button', 'data-key': key, 'aria-pressed': 'false', text: MODES[key].label });
        b.addEventListener('click', () => drawDiag(key));
        modeTabs.append(b);
      });
    }
    frag.append(modeTabs ? card('외판·골격 주요 상태', modeTabs, diagBox) : card(noPerf ? '보험 수리 부위' : '외판·골격 주요 상태', diagBox));
    drawDiag(modeKeys[0]);

    // 7) special accidents + owners + insurance summary
    if (data.special) {
      const items = [['전손', data.special.total], ['침수', data.special.flood], ['도난', data.special.theft], ['렌트·영업용', data.special.rental]];
      const grid = el('div', { class: 'rp-special' });
      items.forEach(([label, yes]) => grid.append(el('div', { class: yes ? 'is-yes' : '' }, el('small', { text: label }), el('strong', { text: yes ? '이력 있음' : '이력 없음' }))));
      frag.append(card('특수 사고·용도 이력', grid));
    }
    const owners = data.owners || [];
    if (owners.length || data.repairs.length) {
      const changes = owners.filter((o) => o.type === '소유자 변경').length;
      const total = data.repairs.reduce((sum, r) => sum + (r.cost || 0), 0);
      const dates = new Set(data.repairs.map((r) => r.date || '날짜 미상')).size;
      const tiles = el('div', { class: 'rp-pricecards' },
        el('div', {}, el('small', { text: '소유자 변경' }), el('strong', { text: owners.length ? `${changes}회` : '정보 없음' })),
        el('div', {}, el('small', { text: '보험 수리' }), el('strong', { text: data.repairs.length ? `${dates}회 · ${won(total)}` : '이력 없음' })));
      const kids = [tiles];
      if (owners.length) {
        const ul = el('ul', { class: 'rp-owners' });
        [...owners].sort((a, b) => a.date.localeCompare(b.date)).forEach((o) => ul.append(el('li', {}, el('time', { text: dateText(o.date) }), el('span', { text: o.type }))));
        kids.push(ul);
      }
      frag.append(card('소유·보험 요약', ...kids));
    }

    // 8) price (only when provided)
    if (data.price) {
      const p = data.price;
      const pos = p.high > p.low && p.asking != null ? Math.max(0, Math.min(100, ((p.asking - p.low) / (p.high - p.low)) * 100)) : null;
      let bar = '';
      if (pos !== null) {
        bar = el('div', { class: 'rp-bar' }, el('span', { class: 'rp-bar-mark' }), el('div', { class: 'rp-bar-labels' }, el('span', { text: won(p.low) }), el('span', { text: won(p.high) })));
        bar.firstChild.style.left = `${pos}%`;
      }
      frag.append(card(`가격 추이${data.isExample ? ' (예시 수치)' : ''}`,
        priceChart(p.trend),
        el('div', { class: 'rp-pricecards' },
          el('div', {}, el('small', { text: '판매가' }), el('strong', { text: p.asking != null ? won(p.asking) : '-' })),
          el('div', {}, el('small', { text: '시세 범위' }), el('strong', { text: `${won(p.low)} ~ ${won(p.high)}` }))),
        bar));
    }

    // 9) spec table
    const specs = [['최초 등록', v.firstRegistered], ['연료', v.fuel], ['배기량', v.displacement], ['변속기', v.transmission], ['구동 방식', v.drive], ['색상', v.color]].filter(([, val]) => val);
    if (specs.length) {
      const dl = el('dl', { class: 'rp-specs' });
      specs.forEach(([k, val]) => dl.append(el('dt', { text: k }), el('dd', { text: String(val) })));
      frag.append(card('모델 정보', el('div', { class: 'rp-model' }, carSide(), dl)));
    }

    // 10) repair events grouped by date
    if (data.repairs.length) {
      const groups = {};
      data.repairs.forEach((r) => { const k = r.date || '날짜 미상'; (groups[k] = groups[k] || []).push(r); });
      const cards = el('div', { class: 'rp-events' });
      Object.keys(groups).sort().reverse().forEach((date) => {
        const rows = groups[date];
        const total = rows.reduce((s, r) => s + (r.cost || 0), 0);
        const ids = new Set(rows.map((r) => r.panel));
        const typeOf = Object.fromEntries(rows.map((r) => [r.panel, r.type]));
        const mini = E.diagram(results, (r) => (ids.has(r.id)
          ? { fill: typeOf[r.id] === '교환' ? '#3B82F6' : '#F04438', label: typeOf[r.id] }
          : { fill: LIGHT, label: '해당 없음' }));
        mini.setAttribute('class', 'diagram diagram-mini');
        const ul = el('ul', { class: 'rp-event-rows' });
        rows.forEach((r) => ul.append(el('li', {}, el('span', { text: E.LABEL[r.panel] || r.panel }), chip(r.type === '교환' ? 'chip-blue' : 'chip-red', r.type), el('em', { text: r.cost == null ? '-' : won(r.cost) }))));
        cards.append(el('article', { class: 'rp-event' },
          el('header', {}, el('strong', { text: dateText(date) }), el('span', { text: total ? `합계 ${won(total)}` : '' })),
          el('div', { class: 'rp-event-body' }, mini, ul)));
      });
      frag.append(card('보험 수리 내역', cards));
    }

    // 11) maintenance history + mileage consistency
    if (data.maintenance.length) {
      const recs = [...data.maintenance].sort((a, b) => a.date.localeCompare(b.date));
      const reversals = recs.filter((r, i) => i > 0 && r.km < recs[i - 1].km).length;
      const ul = el('ul', { class: 'rp-maint' });
      [...recs].reverse().forEach((r) => ul.append(el('li', {}, el('time', { text: dateText(r.date) }), el('span', { text: r.item }), el('em', { text: `${Number(r.km).toLocaleString('ko-KR')}km` }))));
      frag.append(card('정비 이력',
        el('p', { class: `rp-mileage rp-mileage-${reversals ? 'bad' : 'ok'}`, text: reversals ? `주행거리가 줄어든 구간 ${reversals}곳` : '정비 기록상 주행거리 흐름이 자연스러워요' }),
        ul));
    } else {
      frag.append(card('정비 이력', el('p', { class: 'rp-empty', text: '조회된 정비 이력이 없어요. 판매자에게 정비 내역을 요청해 보세요.' })));
    }

    // 12) footer
    frag.append(el('p', { class: 'rp-foot', text: '※ 입력된 기록만으로 만든 참고용 리포트입니다. 기록에 없는 수리는 반영되지 않으며, 최종 판단은 직접 점검과 전문가 확인으로 하세요.' }));
    const again = el('button', { type: 'button', class: 'btn btn-sm btn-outline-dark rp-again', text: '다른 번호로 조회하기' });
    again.addEventListener('click', () => { document.getElementById('plate').focus(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
    frag.append(again);
    return frag;
  };

  /* ---------- vehicle kind / owner verification step (between the plate number and the report) ---------- */
  const AUTH_KINDS = [
    { id: 'dealer', label: '매매상사 보유 차량', desc: '매매상사 명의 차량은 소유주 동의 없이 조회돼요' },
    { id: 'private', label: '개인 소유 차량', desc: '소유주가 휴대폰 본인확인으로 정보 제공에 동의해야 조회돼요' },
  ];

  const buildAuth = (plate, ctx) => {
    const frag = document.createDocumentFragment();
    const connected = !!window.MALGEUN_API_URL;
    if (!connected) {
      frag.append(el('div', { class: 'rp-banner' },
        el('strong', { text: '조회·본인인증 연결 전 · 예시 화면' }),
        el('span', { text: '실제 인증과 조회는 진행되지 않아요. 이름·전화번호·주민등록번호는 입력받지도, 저장하지도 않아요.' })));
    }

    const steps = el('ol', { class: 'rp-steps', 'aria-label': '진행 단계' });
    ['차량번호 입력', '차량 구분·확인', '리포트 확인'].forEach((label, i) => {
      const li = el('li', { class: i === 0 ? 'is-done' : (i === 1 ? 'is-now' : ''), text: label });
      if (i === 1) li.setAttribute('aria-current', 'step');
      steps.append(li);
    });

    const status = el('p', { class: 'rp-auth-status', role: 'status', 'aria-live': 'polite' });
    const proceed = el('button', { type: 'button', class: 'btn btn-primary rp-auth-go', text: '예시 리포트 보기' });
    proceed.hidden = true;
    const setStatus = (text, bad) => { status.textContent = text; status.classList.toggle('is-error', !!bad); };
    const list = el('div', { class: 'rp-methods', role: 'group', 'aria-label': '차량 구분' });
    let chosen = 'private';
    proceed.addEventListener('click', () => ctx.done('', chosen));

    const buttons = AUTH_KINDS.map((k) => {
      const b = el('button', { type: 'button', class: 'rp-method', 'aria-pressed': 'false' },
        el('strong', { text: k.label }), el('span', { text: k.desc }));
      b.addEventListener('click', async () => {
        chosen = k.id;
        buttons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        proceed.hidden = true;
        setStatus('');
        // dealership-owned car: no owner consent step
        if (k.id === 'dealer') {
          if (connected) { ctx.done('', 'dealer'); return; }
          setStatus('조회는 아직 연결되지 않았어요. 지금은 예시 리포트로 화면만 볼 수 있어요.');
          proceed.hidden = false;
          return;
        }
        // privately owned car: the owner must verify by mobile phone
        const hook = window.MALGEUN_AUTH;
        if (hook && typeof hook.start === 'function') {
          setStatus('인증을 진행하는 중이에요…');
          try {
            const token = await hook.start('phone', plate);
            if (!token) throw new Error('인증 결과를 받지 못했어요.');
            if (!/^[\x21-\x7e]+$/.test(String(token))) throw new Error('인증 결과의 형식이 올바르지 않아요.');
            ctx.done(String(token), 'private');
          } catch (err) { setStatus(`인증하지 못했어요. ${err.message}`, true); }
          return;
        }
        if (connected) { setStatus('본인인증이 연결되어 있지 않아 진행할 수 없어요.', true); return; }
        setStatus('휴대폰 본인확인은 아직 연결되지 않았어요. 연결되면 소유주가 인증 창에서 직접 이름과 차량번호를 입력하고 휴대폰으로 인증해요. 이 사이트는 그 정보를 받지 않아요. 지금은 예시 리포트로 화면만 볼 수 있어요.');
        proceed.hidden = false;
      });
      list.append(b);
      return b;
    });

    const back = el('button', { type: 'button', class: 'btn btn-sm btn-outline-dark rp-again', text: '차량번호 다시 입력' });
    back.addEventListener('click', () => { document.getElementById('plate').focus(); window.scrollTo({ top: 0, behavior: 'smooth' }); });

    frag.append(el('section', { class: 'rp-card rp-auth' },
      steps,
      el('p', { class: 'rp-auth-plate', text: `입력한 번호 ${plate}` }),
      el('h3', { text: '어떤 차량인가요?' }),
      el('p', { class: 'rp-auth-lead', text: '차량 소유 형태에 따라 확인 절차가 달라져요. 해당하는 쪽을 선택하세요.' }),
      list, status, proceed), back);
    return frag;
  };

  /* ---------- wiring ---------- */
  const msg = document.getElementById('plateMsg');
  const say = (text, bad) => { msg.textContent = text; msg.classList.toggle('is-error', !!bad); };
  const state = { plate: '', variant: 'inspected', token: '', kind: 'private' };

  const show = async () => {
    section.hidden = false;
    root.replaceChildren(el('p', { class: 'rp-loading', text: '리포트를 만드는 중…' }));
    try {
      const data = await fetchReport(state.plate, state.variant, state.token, state.kind);
      const ctx = { variant: state.variant, setVariant: (k) => { state.variant = k; show(); } };
      root.replaceChildren(buildReport(data, state.plate, ctx));
    } catch (err) {
      root.replaceChildren(el('p', { class: 'rp-error', role: 'alert', text: `조회하지 못했어요. ${err.message}` }));
    }
  };

  const showAuth = () => {
    section.hidden = false;
    state.token = '';
    root.replaceChildren(buildAuth(state.plate, { done: (token, kind) => { state.token = token; state.kind = kind; show(); } }));
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const plate = form.plate.value.trim();
    if (!PLATE.test(plate)) {
      say('차량번호 형식을 확인해 주세요. (예: 12가 3456)', true);
      form.plate.focus();
      return;
    }
    say('');
    state.plate = plate;
    showAuth();
    section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
})();
