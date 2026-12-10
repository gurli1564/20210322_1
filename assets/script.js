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

  /* ---------- Hero form (demo only: nothing is sent anywhere) ---------- */
  const form = document.getElementById('hero-form');
  const msg = document.getElementById('formMsg');
  // Korean plate formats such as "12가 3456" or "123가 4567"
  const PLATE = /^\d{2,3}\s?[가-힣]\s?\d{4}$/;
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const value = form.plate.value.trim();
    msg.classList.remove('is-error');
    if (!PLATE.test(value)) {
      msg.classList.add('is-error');
      msg.textContent = '차량번호 형식을 확인해 주세요. (예: 12가 3456)';
      form.plate.focus();
      return;
    }
    msg.textContent = '데모 사이트라 실제 조회는 진행되지 않아요. 아래에서 리포트 예시를 확인해 보세요!';
    document.getElementById('report').scrollIntoView({ behavior: 'smooth' });
  });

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

  /* ---------- AI recommendation (sample data) ---------- */
  const CARS = [
    { name: '샘플 컴팩트 세단 1.6',  type: '세단', year: 2019, km: 51200, price: 1480, clean: true },
    { name: '샘플 중형 세단 2.0',    type: '세단', year: 2020, km: 38700, price: 2390, clean: true },
    { name: '샘플 준대형 세단 3.0',  type: '세단', year: 2018, km: 72100, price: 2980, clean: false },
    { name: '샘플 소형 SUV 1.6 터보', type: 'SUV', year: 2021, km: 29800, price: 2250, clean: true },
    { name: '샘플 중형 SUV 2.2 디젤', type: 'SUV', year: 2017, km: 96400, price: 1990, clean: false },
    { name: '샘플 대형 SUV 3.5',      type: 'SUV', year: 2020, km: 44500, price: 4380, clean: true },
    { name: '샘플 경차 1.0',          type: '경차', year: 2019, km: 33900, price: 860,  clean: true },
    { name: '샘플 경차 1.0 터보',     type: '경차', year: 2022, km: 14300, price: 1320, clean: true },
  ];

  const typeChips = document.getElementById('typeChips');
  const budget = document.getElementById('budget');
  const budgetOut = document.getElementById('budgetOut');
  const cleanOnly = document.getElementById('cleanOnly');
  const list = document.getElementById('carList');
  const count = document.getElementById('resultCount');
  const won = (n) => `${n.toLocaleString('ko-KR')}만원`;

  const render = () => {
    const type = typeChips.querySelector('.is-active').dataset.type;
    const max = Number(budget.value);
    budgetOut.textContent = won(max);

    const rows = CARS
      .filter((c) => (type === 'all' || c.type === type) && c.price <= max && (!cleanOnly.checked || c.clean))
      .sort((a, b) => a.price - b.price);

    count.innerHTML = `조건에 맞는 매물 <strong>${rows.length}대</strong>`;
    list.replaceChildren();

    if (!rows.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = '조건에 맞는 매물이 없어요. 예산이나 차종을 조정해 보세요.';
      list.append(li);
      return;
    }

    rows.forEach((c) => {
      const li = document.createElement('li');
      li.className = 'car-item';

      const info = document.createElement('div');
      const h = document.createElement('h3');
      h.textContent = c.name;
      const meta = document.createElement('p');
      meta.className = 'meta';
      meta.textContent = `${c.year}년형 · ${c.km.toLocaleString('ko-KR')}km`;
      const tags = document.createElement('div');
      tags.className = 'tags';
      const t1 = document.createElement('span');
      t1.className = c.clean ? 'tag' : 'tag tag-warn';
      t1.textContent = c.clean ? '이력 양호' : '판금 이력 있음';
      const t2 = document.createElement('span');
      t2.className = 'tag';
      t2.textContent = c.type;
      tags.append(t1, t2);
      info.append(h, meta, tags);

      const price = document.createElement('div');
      price.className = 'price';
      price.textContent = won(c.price);

      li.append(info, price);
      list.append(li);
    });
  };

  typeChips.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    typeChips.querySelectorAll('.chip').forEach((c) => {
      const on = c === chip;
      c.classList.toggle('is-active', on);
      c.setAttribute('aria-pressed', String(on));
    });
    render();
  });
  budget.addEventListener('input', render);
  cleanOnly.addEventListener('change', render);
  render();
})();
