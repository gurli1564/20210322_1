(() => {
  'use strict';

  const form = document.getElementById('builderForm');
  if (!form) return;

  /* ---------- Data ---------- */
  // [id, label, group]
  const PANELS = [
    ['hood', '후드', '외판'],
    ['fender-l', '프론트 펜더(좌)', '외판'],
    ['fender-r', '프론트 펜더(우)', '외판'],
    ['door-fl', '프론트 도어(좌)', '외판'],
    ['door-fr', '프론트 도어(우)', '외판'],
    ['door-rl', '리어 도어(좌)', '외판'],
    ['door-rr', '리어 도어(우)', '외판'],
    ['trunk', '트렁크 리드', '외판'],
    ['roof', '루프 패널', '외판'],
    ['quarter-l', '쿼터 패널(좌)', '외판'],
    ['quarter-r', '쿼터 패널(우)', '외판'],
    ['sill-l', '사이드실 패널(좌)', '외판'],
    ['sill-r', '사이드실 패널(우)', '외판'],
    ['rad', '라디에이터 서포트', '외판'],
    ['front-panel', '프론트 패널', '주요골격'],
    ['cross', '크로스 멤버', '주요골격'],
    ['member-l', '프론트 사이드 멤버(좌)', '주요골격'],
    ['member-r', '프론트 사이드 멤버(우)', '주요골격'],
    ['pillar-l', '필러 패널(좌)', '주요골격'],
    ['pillar-r', '필러 패널(우)', '주요골격'],
    ['wheelhouse-l', '휠하우스(좌)', '주요골격'],
    ['wheelhouse-r', '휠하우스(우)', '주요골격'],
    ['rear-panel', '리어 패널', '주요골격'],
    ['trunk-floor', '트렁크 플로어', '주요골격'],
  ];
  const LABEL = Object.fromEntries(PANELS.map(([id, name]) => [id, name]));

  // Top view of the car, front at the top: id -> [x, y, w, h]
  const ZONES = {
    rad: [70, 12, 100, 14],
    hood: [74, 30, 92, 72],
    'fender-l': [54, 38, 18, 64],
    'fender-r': [168, 38, 18, 64],
    'door-fl': [54, 106, 22, 62],
    'door-fr': [164, 106, 22, 62],
    'door-rl': [54, 172, 22, 60],
    'door-rr': [164, 172, 22, 60],
    roof: [80, 106, 80, 126],
    'sill-l': [44, 106, 8, 126],
    'sill-r': [188, 106, 8, 126],
    'quarter-l': [54, 236, 22, 68],
    'quarter-r': [164, 236, 22, 68],
    trunk: [80, 236, 80, 68],
  };

  const PERF = ['정상', '판금·용접', '교환', '부식'];
  const REPAIR_TYPES = ['판금·도색', '교환'];
  // Which insurance repair type corresponds to a mark on the inspection record
  const PERF_TO_REPAIR = { '판금·용접': '판금·도색', 교환: '교환' };

  const STATUS = {
    ok: { label: '이상 없음', color: '#EEF2F6', text: '#6B7787' },
    match: { label: '기록 일치(수리 있음)', color: '#00A37A', text: '#fff' },
    mismatch: { label: '기록 불일치', color: '#F04438', text: '#fff' },
    typediff: { label: '수리 유형 다름', color: '#FF8A1F', text: '#fff' },
    unins: { label: '보험 이력 없음', color: '#FFD166', text: '#4a3500' },
    // only used when the car has no inspection record (perf === null)
    repaironly: { label: '수리 이력만 있음', color: '#8B5CF6', text: '#fff' },
    unknown: { label: '기록 없음', color: '#EEF2F6', text: '#6B7787' },
  };

  /* ---------- Build form controls ---------- */
  const perfBox = document.getElementById('perfPanels');
  const repairRows = document.getElementById('repairRows');
  const out = document.getElementById('reportOut');
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const el = (tag, props = {}, ...kids) => {
    const node = document.createElement(tag);
    Object.entries(props).forEach(([k, v]) => {
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else node.setAttribute(k, v);
    });
    kids.forEach((c) => node.append(c));
    return node;
  };

  const buildPerf = () => {
    let lastGroup = '';
    PANELS.forEach(([id, name, group]) => {
      if (group !== lastGroup) {
        perfBox.append(el('p', { class: 'perf-group', text: group }));
        lastGroup = group;
      }
      const sel = el('select', { 'data-panel': id, 'aria-label': `${name} 상태` });
      PERF.forEach((v) => sel.append(el('option', { value: v, text: v })));
      perfBox.append(el('label', { class: 'perf-row' }, el('span', { text: name }), sel));
    });
  };

  const panelSelect = () => {
    const sel = el('select', { class: 'r-panel', 'aria-label': '수리 부위' });
    sel.append(el('option', { value: '', text: '부위 선택' }));
    PANELS.forEach(([id, name]) => sel.append(el('option', { value: id, text: name })));
    return sel;
  };

  const addRepair = (data = {}) => {
    const li = el('li', { class: 'repair-row' });
    const panel = panelSelect();
    panel.value = data.panel || '';
    const type = el('select', { class: 'r-type', 'aria-label': '수리 유형' });
    REPAIR_TYPES.forEach((v) => type.append(el('option', { value: v, text: v })));
    type.value = data.type || REPAIR_TYPES[0];
    const date = el('input', { class: 'r-date', type: 'date', 'aria-label': '수리 날짜' });
    date.value = data.date || '';
    const cost = el('input', { class: 'r-cost', type: 'number', min: '0', inputmode: 'numeric', placeholder: '비용(만원)', 'aria-label': '수리 비용(만원)' });
    cost.value = data.cost ?? '';
    const del = el('button', { type: 'button', class: 'row-del row-del-light', 'aria-label': '이 수리 이력 삭제', text: '×' });
    del.addEventListener('click', () => { li.remove(); markEdited(); });
    li.append(panel, type, date, cost, del);
    repairRows.append(li);
    return li;
  };

  /* ---------- Read state ---------- */
  const readState = () => {
    const noPerf = document.getElementById('bNoPerf').checked;
    const perf = noPerf ? null : {};
    if (!noPerf) perfBox.querySelectorAll('select[data-panel]').forEach((s) => { perf[s.dataset.panel] = s.value; });
    const repairs = [];
    repairRows.querySelectorAll('.repair-row').forEach((li) => {
      const panel = li.querySelector('.r-panel').value;
      if (!panel) return;
      const costRaw = li.querySelector('.r-cost').value;
      repairs.push({
        panel,
        type: li.querySelector('.r-type').value,
        date: li.querySelector('.r-date').value,
        cost: costRaw === '' ? null : Number(costRaw),
      });
    });
    return {
      name: document.getElementById('bName').value.trim(),
      year: document.getElementById('bYear').value,
      km: document.getElementById('bKm').value,
      perf,
      repairs,
    };
  };

  /* ---------- Cross-check engine ---------- */
  const analyse = ({ perf, repairs }) => {
    const byPanel = {};
    repairs.forEach((r) => { (byPanel[r.panel] = byPanel[r.panel] || []).push(r); });

    const noPerf = perf === null;
    return PANELS.map(([id, name, group]) => {
      const mark = noPerf ? null : (perf[id] || '정상');
      const rs = byPanel[id] || [];
      const types = [...new Set(rs.map((r) => r.type))];
      let status;
      if (noPerf) status = rs.length ? 'repaironly' : 'unknown';
      else if (mark === '정상' && !rs.length) status = 'ok';
      else if (mark === '정상') status = 'mismatch';
      else if (!rs.length) status = 'unins';
      else status = types.includes(PERF_TO_REPAIR[mark]) ? 'match' : 'typediff';
      return { id, name, group, mark, repairs: rs, types, status };
    });
  };

  const findingText = (r) => {
    const when = r.repairs.map((x) => x.date).filter(Boolean).sort().map((d) => d.replace(/-/g, '.'))[0];
    const repairTxt = `${r.types.join('·')}${when ? ` (${when})` : ''}`;
    switch (r.status) {
      case 'mismatch': return `성능점검기록부에는 “정상”인데 보험 수리 이력에는 ${repairTxt} 기록이 있어요.`;
      case 'typediff': return `성능점검기록부는 “${r.mark}”, 보험 수리 이력은 ${repairTxt}으로 유형이 달라요.`;
      case 'unins': return `성능점검기록부에 “${r.mark}” 표시가 있지만 보험 수리 이력은 없어요. 보험 처리 없이 수리했을 수 있어요.`;
      case 'repaironly': return `보험 수리 이력에 ${repairTxt} 기록이 있어요. 성능기록부가 없어 점검 결과와는 비교할 수 없어요.`;
      case 'match': return `성능점검기록부(“${r.mark}”)와 보험 수리 이력(${repairTxt})이 일치해요.`;
      default: return '';
    }
  };

  const opinion = (counts, repairCount, noPerf = false) => {
    if (noPerf) {
      return {
        level: 'warn',
        title: '성능기록부 없음',
        body: `개인 거래 차량 등은 성능점검기록부가 없을 수 있어요. 보험 수리 이력${repairCount ? ` ${repairCount}건` : ''}만으로는 자비로 고친 수리와 현재 상태를 알 수 없으니, 판매자에게 정비 내역을 요청하고 직접 점검(가능하면 리프트 점검)을 받아 보세요.`,
      };
    }
    if (counts.mismatch) {
      return {
        level: 'bad',
        title: '기록이 서로 다른 부위가 있어요',
        body: `성능점검기록부에는 정상인데 보험 수리 이력이 있는 부위가 ${counts.mismatch}곳입니다. 판매자에게 수리 경위와 근거 서류를 요청하고, 하부와 골격까지 보는 정밀 점검을 받은 뒤 결정하세요. 가격 협상의 근거로도 쓸 수 있어요.`,
      };
    }
    if (counts.typediff || counts.unins) {
      return {
        level: 'warn',
        title: '확인이 필요한 부위가 있어요',
        body: '기록 간 차이가 일부 있어요. 해당 부위를 직접 확인하고, 보험 처리 없이 수리한 이력이 있는지 판매자에게 물어보세요.',
      };
    }
    if (repairCount || counts.match) {
      return {
        level: 'ok',
        title: '수리 이력은 있지만 기록은 서로 일치해요',
        body: '입력한 두 기록의 내용이 맞아요. 수리한 부위의 마감 상태와 하부 부식, 누유 여부는 직접 확인하세요.',
      };
    }
    return {
      level: 'ok',
      title: '입력한 기록에서는 차이가 보이지 않아요',
      body: '다만 이 결과는 입력한 값에만 근거해요. 보험 처리 없이 고친 수리는 기록에 남지 않을 수 있으니 직접 점검과 시운전을 꼭 해 보세요.',
    };
  };

  /* ---------- Render report ---------- */
  const svg = (name, attrs = {}) => {
    const n = document.createElementNS(SVG_NS, name);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, String(v)));
    return n;
  };

  const defaultPaint = (r) => ({ fill: STATUS[r.status].color, label: STATUS[r.status].label });

  const diagram = (results, paint = defaultPaint) => {
    const root = svg('svg', { viewBox: '0 0 240 320', role: 'img', class: 'diagram', 'aria-label': '차량 상단 투시도: 부위별 기록 비교 결과' });
    root.append(svg('rect', { x: 36, y: 4, width: 168, height: 312, rx: 52, fill: '#F7F9FB', stroke: '#C9D2DE', 'stroke-width': 2 }));
    const byId = Object.fromEntries(results.map((r) => [r.id, r]));
    Object.entries(ZONES).forEach(([id, [x, y, w, h]]) => {
      const r = byId[id];
      const p = paint(r);
      const rect = svg('rect', { x, y, width: w, height: h, rx: 8, fill: p.fill, stroke: '#C9D2DE' });
      const t = svg('title');
      t.textContent = `${r.name}: ${p.label}`;
      rect.append(t);
      root.append(rect);
    });
    ['앞', '뒤'].forEach((txt, i) => {
      const label = svg('text', { x: 120, y: i ? 316 : 11, 'text-anchor': 'middle', 'font-size': 9, fill: '#6B7787' });
      label.textContent = txt;
      root.append(label);
    });
    return root;
  };

  const fmtDate = (d) => (d ? d.replace(/-/g, '.') : '-');
  let isExample = false;

  const render = () => {
    const state = readState();
    const results = analyse(state);
    const counts = { ok: 0, match: 0, mismatch: 0, typediff: 0, unins: 0 };
    results.forEach((r) => { counts[r.status] += 1; });
    const noPerf = state.perf === null;
    const op = opinion(counts, state.repairs.length, noPerf);

    out.replaceChildren();
    if (isExample) out.append(el('p', { class: 'example-banner', text: '예시 데이터로 만든 리포트입니다. 실제 차량과 관계없어요.' }));

    // header
    const meta = [state.year ? `${state.year}년형` : '', state.km ? `${Number(state.km).toLocaleString('ko-KR')}km` : ''].filter(Boolean).join(' · ');
    const head = el('div', { class: 'out-head' },
      el('div', {}, el('h3', { text: state.name || '이름 없는 차량' }), el('p', { class: 'out-meta', text: meta || '연식·주행거리 미입력' })),
      el('span', { class: `badge badge-${op.level}`, text: noPerf ? '성능기록부 없음' : (counts.mismatch ? `불일치 ${counts.mismatch}건` : (counts.typediff + counts.unins ? `확인 ${counts.typediff + counts.unins}건` : '차이 없음')) }));
    out.append(head);

    // summary tiles
    const tiles = el('div', { class: 'tiles' });
    (noPerf
      ? [['수리 이력 부위', counts.repaironly, 'warn'], ['비교 가능', 0, 'ok']]
      : [['기록 불일치', counts.mismatch, 'bad'], ['유형 다름·이력 없음', counts.typediff + counts.unins, 'warn'], ['기록 일치', counts.match, 'ok']]
    ).forEach(([label, n, cls]) => {
      tiles.append(el('div', { class: `tile tile-${cls}` }, el('strong', { text: String(n) }), el('span', { text: label })));
    });
    out.append(tiles);

    // opinion
    out.append(el('div', { class: `opinion opinion-${op.level}` }, el('strong', { text: op.title }), el('p', { text: op.body })));

    // diagram + legend
    const diagWrap = el('div', { class: 'diag-wrap' });
    diagWrap.append(diagram(results));
    const legend = el('ul', { class: 'diag-legend' });
    Object.entries(STATUS).forEach(([k, v]) => {
      const sw = el('i', { class: 'swatch' });
      sw.style.background = v.color;
      legend.append(el('li', {}, sw, el('span', { text: v.label })));
    });
    diagWrap.append(legend);
    out.append(diagWrap);

    // findings
    const order = ['mismatch', 'typediff', 'unins', 'match', 'repaironly'];
    const findings = results.filter((r) => order.includes(r.status) || r.status === 'repaironly').sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status));
    if (findings.length) {
      out.append(el('h4', { text: '부위별 비교 결과' }));
      const ul = el('ul', { class: 'findings' });
      findings.forEach((r) => {
        const dot = el('span', { class: 'f-dot' });
        dot.style.background = STATUS[r.status].color;
        dot.style.borderColor = r.status === 'ok' ? '#C9D2DE' : 'transparent';
        ul.append(el('li', {}, dot, el('div', {}, el('strong', { text: `${r.name}${r.group === '주요골격' ? ' · 골격' : ''}` }), el('small', { text: findingText(r) }))));
      });
      out.append(ul);
    }

    // repair history table
    if (state.repairs.length) {
      out.append(el('h4', { text: '보험 수리 내역' }));
      const table = el('table', { class: 'out-table' });
      table.append(el('caption', { class: 'sr-only', text: '보험 수리 내역' }));
      const thead = el('thead', {}, el('tr', {}, ...['날짜', '부위', '유형', '비용', '점검기록부'].map((h) => el('th', { scope: 'col', text: h }))));
      const tbody = el('tbody');
      [...state.repairs].sort((a, b) => (a.date || '9').localeCompare(b.date || '9')).forEach((r) => {
        const mark = noPerf ? '성능기록부 없음' : (state.perf[r.panel] || '정상');
        tbody.append(el('tr', {}, ...[fmtDate(r.date), LABEL[r.panel], r.type, r.cost === null ? '-' : `${r.cost.toLocaleString('ko-KR')}만원`, mark].map((t) => el('td', { text: t }))));
      });
      table.append(thead, tbody);
      out.append(el('div', { class: 'table-wrap table-wrap-light' }, table));
      const total = state.repairs.reduce((s, r) => s + (r.cost || 0), 0);
      if (total > 0) out.append(el('p', { class: 'out-total', text: `입력한 수리 비용 합계 ${total.toLocaleString('ko-KR')}만원` }));
    }

    out.append(el('p', { class: 'out-note', text: '※ 입력한 값만으로 만든 참고용 리포트입니다. 기록에 없는 수리는 반영되지 않으며, 최종 판단은 직접 점검과 전문가 확인으로 하세요.' }));
  };

  /* ---------- Examples ---------- */
  const setForm = (ex) => {
    document.getElementById('bName').value = ex.name;
    document.getElementById('bYear').value = ex.year;
    document.getElementById('bKm').value = ex.km;
    document.getElementById('bNoPerf').checked = ex.perf === null;
    syncNoPerf();
    perfBox.querySelectorAll('select[data-panel]').forEach((s) => { s.value = (ex.perf && ex.perf[s.dataset.panel]) || '정상'; });
    repairRows.replaceChildren();
    ex.repairs.forEach((r) => addRepair(r));
  };

  const EXAMPLES = {
    mismatch: {
      name: '예시 SUV 2.0 디젤', year: 2017, km: 82400,
      perf: { 'door-fl': '정상', 'quarter-r': '판금·용접', trunk: '판금·용접', rad: '판금·용접' },
      repairs: [
        { panel: 'door-fl', type: '판금·도색', date: '2021-03-12', cost: 85 },
        { panel: 'fender-l', type: '교환', date: '2021-03-12', cost: 120 },
        { panel: 'quarter-r', type: '판금·도색', date: '2022-07-04', cost: 60 },
        { panel: 'trunk', type: '교환', date: '2020-11-23', cost: 95 },
      ],
    },
    private: {
      name: '예시 소형 SUV 1.6 (개인 거래)', year: 2018, km: 61500,
      perf: null,
      repairs: [{ panel: 'door-rl', type: '판금·도색', date: '2022-02-10', cost: 55 }],
    },
    match: {
      name: '예시 중형 세단 2.0', year: 2019, km: 38700,
      perf: { 'door-rr': '판금·용접' },
      repairs: [{ panel: 'door-rr', type: '판금·도색', date: '2019-08-02', cost: 45 }],
    },
  };

  const loadExample = (key) => {
    setForm(EXAMPLES[key]);
    isExample = true;
    render();
  };

  const markEdited = () => { isExample = false; };

  // When "no inspection record" is ticked, the per-panel selects are irrelevant
  function syncNoPerf() {
    const off = document.getElementById('bNoPerf').checked;
    perfBox.classList.toggle('is-off', off);
    perfBox.querySelectorAll('select').forEach((s) => { s.disabled = off; });
  }

  /* ---------- Wire up ---------- */
  buildPerf();
  addRepair();

  form.addEventListener('input', markEdited);
  form.addEventListener('change', markEdited);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    render();
    out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });
  document.getElementById('repairAdd').addEventListener('click', () => addRepair().querySelector('.r-panel').focus());
  document.getElementById('exMismatch').addEventListener('click', () => loadExample('mismatch'));
  document.getElementById('exMatch').addEventListener('click', () => loadExample('match'));
  document.getElementById('exPrivate').addEventListener('click', () => loadExample('private'));
  document.getElementById('bNoPerf').addEventListener('change', syncNoPerf);
  document.getElementById('bReset').addEventListener('click', () => {
    form.reset();
    perfBox.querySelectorAll('select[data-panel]').forEach((s) => { s.value = '정상'; });
    syncNoPerf();
    repairRows.replaceChildren();
    addRepair();
    isExample = false;
    out.replaceChildren(el('p', { class: 'out-empty', text: '값을 입력하고 리포트 만들기를 누르면 여기에 리포트가 나타나요.' }));
  });
  // Shared with lookup.js (the plate-number report screen)
  window.MalgeunEngine = { PANELS, LABEL, ZONES, STATUS, analyse, findingText, opinion, diagram, el, svg };
})();
