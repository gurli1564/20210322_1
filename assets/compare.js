(() => {
  'use strict';

  const form = document.getElementById('cmpForm');
  if (!form) return;

  const STORE_KEY = 'malgeuncha-compare-v1';
  const table = document.getElementById('cmpTable');
  const tbody = table.querySelector('tbody');
  const emptyEl = document.getElementById('cEmpty');
  const countEl = document.getElementById('cCount');
  const sortEl = document.getElementById('cSort');
  const msg = document.getElementById('cMsg');
  const THIS_YEAR = new Date().getFullYear();
  const MAX_ITEMS = 30;

  const EXAMPLE = [
    { name: '예시 컴팩트 세단 1.6', year: 2019, km: 51200, price: 1480, acc: '무사고', memo: '예시 데이터' },
    { name: '예시 중형 세단 2.0', year: 2020, km: 38700, price: 2390, acc: '단순수리', memo: '예시 데이터' },
    { name: '예시 소형 SUV 1.6 터보', year: 2021, km: 29800, price: 2250, acc: '무사고', memo: '예시 데이터' },
    { name: '예시 중형 SUV 2.2 디젤', year: 2017, km: 96400, price: 1990, acc: '사고 있음', memo: '예시 데이터' },
  ];

  let items = [];
  const nextId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

  const load = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '[]');
      return Array.isArray(raw)
        ? raw.filter((x) => x && typeof x.name === 'string' && [x.year, x.km, x.price].every(Number.isFinite))
          .map((x) => ({ ...x, id: x.id || nextId(), acc: x.acc || '모름', memo: typeof x.memo === 'string' ? x.memo : '' }))
        : [];
    } catch { return []; }
  };
  const save = () => {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(items)); } catch { /* storage unavailable */ }
  };

  const perYear = (c) => c.km / Math.max(1, THIS_YEAR - c.year);

  const td = (text, cls) => {
    const c = document.createElement('td');
    c.textContent = text;
    if (cls) c.className = cls;
    return c;
  };

  const badge = (text) => {
    const b = document.createElement('span');
    b.className = 'best';
    b.textContent = text;
    return b;
  };

  const render = () => {
    const key = sortEl.value;
    const list = [...items];
    if (key === 'price') list.sort((a, b) => a.price - b.price);
    else if (key === 'km') list.sort((a, b) => a.km - b.km);
    else if (key === 'year') list.sort((a, b) => b.year - a.year);

    tbody.replaceChildren();
    table.hidden = !list.length;
    emptyEl.hidden = !!list.length;
    countEl.textContent = list.length ? `후보 ${list.length}대` : '';

    const minPrice = Math.min(...items.map((c) => c.price));
    const minKm = Math.min(...items.map((c) => c.km));
    const maxYear = Math.max(...items.map((c) => c.year));
    const compare = items.length >= 2;

    list.forEach((c) => {
      const tr = document.createElement('tr');

      const name = document.createElement('td');
      const strong = document.createElement('strong');
      strong.textContent = c.name;
      name.append(strong);
      if (c.memo) {
        const small = document.createElement('small');
        small.textContent = c.memo;
        name.append(small);
      }
      tr.append(name);

      const year = td(`${c.year}년형`);
      if (compare && c.year === maxYear) year.append(badge('최신'));
      const km = td(`${c.km.toLocaleString('ko-KR')}km`);
      if (compare && c.km === minKm) km.append(badge('최저'));
      const avg = td(`연 ${Math.round(perYear(c)).toLocaleString('ko-KR')}km`);
      const price = td(`${c.price.toLocaleString('ko-KR')}만원`, 'num-strong');
      if (compare && c.price === minPrice) price.append(badge('최저'));
      const acc = td('');
      const tag = document.createElement('span');
      tag.className = `verdict ${c.acc === '사고 있음' ? 'verdict-bad' : (c.acc === '단순수리' || c.acc === '모름' ? 'verdict-warn' : '')}`.trim();
      tag.textContent = c.acc;
      acc.append(tag);

      const delCell = document.createElement('td');
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'row-del row-del-light';
      del.textContent = '×';
      del.setAttribute('aria-label', `${c.name} 삭제`);
      del.addEventListener('click', () => {
        items = items.filter((x) => x.id !== c.id);
        save();
        render();
      });
      delCell.append(del);

      tr.append(year, km, avg, price, acc, delCell);
      tbody.append(tr);
    });
  };

  const say = (text, bad) => {
    msg.textContent = text;
    msg.classList.toggle('is-error', !!bad);
  };

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('cName').value.trim();
    const year = Number(document.getElementById('cYear').value);
    const km = Number(document.getElementById('cKm').value);
    const price = Number(document.getElementById('cPrice').value);
    const acc = document.getElementById('cAcc').value;
    const memo = document.getElementById('cMemo').value.trim();

    if (!name || !Number.isInteger(year) || year < 1990 || year > THIS_YEAR + 1
      || !Number.isFinite(km) || km < 0 || document.getElementById('cKm').value === ''
      || !Number.isFinite(price) || price < 0 || document.getElementById('cPrice').value === '') {
      say('차량명, 연식(1990~), 주행거리, 가격을 모두 올바르게 입력해 주세요.', true);
      return;
    }
    if (items.length >= MAX_ITEMS) {
      say(`후보는 최대 ${MAX_ITEMS}대까지 저장할 수 있어요.`, true);
      return;
    }
    items.push({ id: nextId(), name, year, km, price, acc, memo });
    save();
    render();
    form.reset();
    document.getElementById('cAcc').value = '모름';
    say(`“${name}”을(를) 추가했어요.`);
    document.getElementById('cName').focus();
  });

  sortEl.addEventListener('change', render);
  document.getElementById('cExample').addEventListener('click', () => {
    items = EXAMPLE.map((x) => ({ ...x, id: nextId() }));
    save();
    render();
    say('예시 후보 4대를 불러왔어요. 실제 매물이 아닙니다.');
  });
  document.getElementById('cClear').addEventListener('click', () => {
    items = [];
    save();
    render();
    say('후보를 모두 지웠어요.');
  });

  items = load();
  render();
})();
