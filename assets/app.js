(() => {
  'use strict';
  const $ = (s) => document.querySelector(s);
  const all = (s) => Array.from(document.querySelectorAll(s));
  const facts = JSON.parse($('#facts').textContent);
  const number = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0, useGrouping: 'always' });
  const fmt = n => number.format(n);
  const money = n => fmt(n) + '\u00a0₽';
  const state = {};
  const setText = (selector, value) => { $(selector).textContent = value; };

  function showPrices() {
    const days = +state.length;
    const key = 'p' + days;
    const group = [...facts.groups[+state.calories]].sort((a,b) => a[key] - b[key]);
    const avg = group.reduce((sum,item) => sum + item[key],0) / group.length;
    all('#bars .barrow').forEach((row, i) => {
      const item = group[i];
      row.querySelector('strong').textContent = item.name;
      row.querySelector('span').textContent = item.program + ' · ' + fmt(item.kcal) + ' ккал';
      row.querySelector('b').textContent = money(item[key]);
      row.querySelector('i').style.width = (100 * item[key] / 12000) + '%';
    });
    const range = document.querySelector('[data-choice="calories"] [aria-pressed="true"]').textContent;
    const gap = group.reduce((sum,item) => sum + item.p5/5 - item.p7/7,0) / group.length;
    const intro = $('#priceIntro');
    const span = document.createElement('strong');
    span.textContent = 'от ' + fmt(group[0][key]) + ' до ' + money(group[2][key]) + ' за ' + days + '\u00a0дней';
    const comparison = days === 7
      ? '. При заказе на неделю каждый день в среднем на ' + money(gap) + ' дешевле, чем в пятидневном наборе.'
      : '. При заказе на пять дней каждый день в среднем на ' + money(gap) + ' дороже, чем в недельном наборе.';
    intro.replaceChildren('Рацион на ' + range + ' в сутки стоит ',span,comparison);
    setText('#avgLabel', 'В среднем за ' + days + ' дней');
    setText('#selectedRange', days + ' дней · ' + range);
    setText('#avgPrice', money(avg));
    setText('#avgDay', money(avg/days) + ' в день');
    setText('#median', money(group[1][key]));
  }
  function updateChoice(group, button) {
    const name = group.dataset.choice;
    const value = button.dataset.value;
    const hold = document.documentElement.classList.contains('ready') && ['brand','day','length','calories'].includes(name) && group.getBoundingClientRect().top > 0;
    const top = hold ? group.getBoundingClientRect().top : 0;
    state[name] = value;
    for (const b of all('[data-choice="' + name + '"] button')) {
      b.setAttribute('aria-pressed', String(b.dataset.value === value));
    }
    if (name === 'length') {
      for (const val of all('[data-five]')) val.textContent = value === '7' ? val.dataset.seven : val.dataset.five;
      for (const label of all('.term')) label.textContent = value + ' дней';
    }
    for (const panel of all('[data-panel="' + name + '"]')) panel.hidden = panel.dataset.id !== value;
    if (name === 'goal') {
      const descriptions = [
        ['Домашняя еда на каждый день','Семь блюд на четыре приёма пищи. Для выбора достаточно знать удобный размер порции.'],
        ['Снижение веса','Выберите знакомый вам ориентир по калорийности. Сравните размер горячего и вес порций, сохранив завтрак из двух блюд.'],
        ['Поддержание веса','Сопоставьте калорийность набора со своим обычным рационом. Проверьте, подходит ли вам размер обеда.'],
        ['Набор массы','Сравните увеличенный вариант со стандартным по калорийности и белку. При необходимости обсудите замену основного блюда.']
      ];
      setText('#goalTitle',descriptions[value][0]);
      setText('#goalHint',descriptions[value][1]);
    }
    if (name === 'filter') {
      for (const row of all('[data-panel="city"][data-id="1"] .company')) {
        row.hidden = value !== 'Все' && row.dataset.group !== value;
      }
    }
    if (['length','calories'].includes(name) && state.length && state.calories) showPrices();
    if (hold) {
      const dy = group.getBoundingClientRect().top - top;
      if (Math.abs(dy)>1) window.scrollBy({top:dy,behavior:'instant'});
    }
  }
  for (const group of all('[data-choice]')) {
    updateChoice(group,group.querySelector('[aria-pressed="true"]'));
    group.addEventListener('click', event => {
      const b = event.target.closest('button');
      if (b) updateChoice(group,b);
    });
    group.addEventListener('keydown', event => {
      if (!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(event.key)) return;
      event.preventDefault();
      const items = Array.from(group.querySelectorAll('button'));
      const d = ['ArrowRight','ArrowDown'].includes(event.key) ? 1 : -1;
      const button = items[(items.indexOf(event.target) + d + items.length) % items.length];
      button.focus();
      updateChoice(group,button);
    });
  }
  const slider = $('#price');
  function delta(v,base) {
    if (Math.round(v) === Math.round(base)) return 'Цена совпадает';
    const percentage = (Math.abs(v-base)/base*100).toFixed(1).replace('.',',');
    return (v < base ? 'Дешевле на ' : 'Дороже на ') + money(Math.abs(v-base)) + ' (' + percentage + '%)';
  }
  function estimate() {
    const p = slider.valueAsNumber;
    slider.style.setProperty('--fill', (p-slider.min)/(slider.max-slider.min)*100+'%');
    slider.setAttribute('aria-valuetext', money(p) + ' за неделю');
    $('#amount').value = money(p);
    setText('#per', money(p/7) + ' в день · ' + money(p*4) + ' за 4 недели');
    setText('#vsMarket',delta(p,facts.base));
    setText('#vsCart',delta(p,facts.regular));
    setText('#priceComment',p < facts.regular
      ? 'В подписку стоит включить перенос доставки и одну замену блюда. Это даст покупателю ещё один повод выбрать набор.'
      : p < facts.base
        ? 'Сумма ниже средней по трём программам, но выше цены тех же блюд с доставкой. Чтобы обосновать доплату, проверьте интерес к заменам и точному интервалу доставки.'
        : 'Цена выше обоих ориентиров. До проверки спроса на дополнительные услуги начинать с такой суммы рискованно.');
    $('#reset').disabled = p === facts.proposal;
  }
  slider.addEventListener('input', estimate);
  $('#reset').addEventListener('click', () => { slider.value = String(facts.proposal); estimate(); slider.focus(); });
  estimate();

  const counters=['tries','buyers','repeats'].map(id=>document.getElementById(id));
  const ratio = (a,b) => b ? (100*a/b).toLocaleString('ru-RU',{maximumFractionDigits:1})+'%' : 'пока нет данных';
  function showRenewals(){
    const [t,b,r]=counters.map(e=>e.valueAsNumber);
    let error='';
    if (counters.some(e=>!Number.isInteger(e.valueAsNumber)||!e.validity.valid)) error='Введите целые числа от 0 до 99 999.';
    else if (b>t) error='Покупателей полного набора не может быть больше, чем получателей пробы.';
    else if (r>b) error='Продлений не может быть больше, чем первых полных заказов.';
    $('.results').classList.toggle('invalid',!!error);
    setText('#paidRatio',error || 'После пробы купили — '+ratio(b,t));
    setText('#repeatRatio',error ? '' : 'Из них продлили — '+ratio(r,b));
    setText('#allRatio',error ? '' : 'От пробы до продления — '+ratio(r,t));
  }
  counters.forEach(e=>e.addEventListener('input',showRenewals));
  showRenewals();

  const nav = $('#nav');
  const toggle = $('.toggle');
  function openNav(value) {
    toggle.setAttribute('aria-expanded',String(value));
    nav.classList.toggle('expanded',value);
  }
  toggle.addEventListener('click', () => openNav(!nav.classList.contains('expanded')));
  document.addEventListener('click', e => { if (!toggle.contains(e.target)) openNav(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('expanded')) { openNav(false); toggle.focus(); }
  });
  const links = all('#nav a');
  const sections = links.map(a => $(a.hash));
  const indicator = $('.progress');
  function onScroll() {
    const atBottom = window.scrollY + innerHeight >= document.documentElement.scrollHeight-3;
    const current = atBottom ? sections.length-1 : sections.filter(s => s.getBoundingClientRect().top <= 145).length - 1;
    links.forEach((l,i) => {
      if (i === current) l.setAttribute('aria-current','location');
      else l.removeAttribute('aria-current');
    });
    indicator.style.transform = 'scaleX(' + Math.min(1,Math.max(0,window.scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight))) + ')';
  }
  window.addEventListener('scroll',onScroll,{passive:true});
  window.addEventListener('resize',onScroll);
  document.addEventListener('toggle',onScroll,true);
  const full = $('.fullscreen');
  full.hidden = !document.fullscreenEnabled;
  full.addEventListener('click',async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { full.hidden = true; }
  });
  document.addEventListener('fullscreenchange', () => {
    full.title = document.fullscreenElement ? 'Выйти из полноэкранного режима' : 'На весь экран';
    full.setAttribute('aria-label',full.title);
  });
  let openedForPrint = [];
  $('.print').addEventListener('click', () => window.print());
  window.addEventListener('beforeprint', () => {
    openedForPrint = all('details:not([open])');
    openedForPrint.forEach(d => { d.open = true; });
  });
  window.addEventListener('afterprint', () => {
    openedForPrint.forEach(d => { d.open = false; });
    openedForPrint = [];
  });
  document.documentElement.classList.add('ready');
  onScroll();
})();
