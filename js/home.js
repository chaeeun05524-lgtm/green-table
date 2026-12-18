/* 홈: 식탁 위와 식탁 주변에 그림 올리기 */

const scene = document.querySelector('.scene');
const tableEl = document.querySelector('.table');
const spin = document.querySelector('.spin');   // 회전하는 식탁보
const svg = document.querySelector('.lines');

// 그림 사이 연결선 보이기: 다시 켜려면 false를 true로 바꾸면 돼
const SHOW_LINES = true;

// 장소 분류마다 색: 번호 동그라미와 연결선에 씀
const PLACE_COLORS = {
  '여행에서': '#7A3E9D',
  '동네에서': '#3F7CB5',
  '누군가에게 받은': '#4E8A3A',
  '카페에서': '#B5651D',
  '집에서': '#D9578E'
};
const otherColors = ['#8A5DB0', '#2E8C8C', '#B5487A'];
const PLACE_ORDER = Object.keys(PLACE_COLORS);   // 식탁 둘레에 놓는 순서 (위쪽부터 시계 방향)
function placeColor(g) {
  if (PLACE_COLORS[g]) return PLACE_COLORS[g];
  const extra = Array.from(new Set(DESSERTS.map(function (d) { return d.groups['장소']; })))
    .filter(function (x) { return !PLACE_COLORS[x]; });
  return otherColors[extra.indexOf(g) % otherColors.length];
}

const onTable = DESSERTS.filter(function (d) { return d.spot !== 'floor'; });
const onFloor = DESSERTS.filter(function (d) { return d.spot === 'floor'; });

// 1. 식탁 위 연결선: 번호 순서대로 한 줄로 잇기 (식탁보와 함께 돎)
//    (그림을 옮기면 drag.js가 다시 부름)
function drawTableLines() {
  svg.innerHTML = '';
  for (let i = 0; i < onTable.length - 1; i++) {
    const a = onTable[i];
    const b = onTable[i + 1];
    const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    line.setAttribute('x1', a.x);
    line.setAttribute('y1', a.y);
    line.setAttribute('x2', b.x);
    line.setAttribute('y2', b.y);
    svg.appendChild(line);
  }
}
// (예전 방식: 식탁 위 그림만 번호 순서로 잇기) 이제 아래 3-1에서 장소별로 그림

// 2. 그림 한 점 만들기 (빨간 번호 + 마우스 올리면 쪽지)
function makeDish(d) {
  const dish = document.createElement('a');
  dish.className = 'dish';
  dish.href = 'detail.html?id=' + d.id;
  dish.style.setProperty('--rot', (d.rotate || 0) + 'deg');
  dish.style.setProperty('--i', d.id - 1);   // 놓이는 순서
  dish.style.setProperty('--gc', placeColor(d.groups['장소']));   // 장소 색 (번호 동그라미)
  dish.dataset.place = d.groups['장소'];
  dish.innerHTML =
    '<img src="' + d.image + '" alt="' + d.name + '">' +
    '<span class="num">' + d.id + '</span>';

  const noteHtml =
    '<b>' + pad(d.id) + '</b>' + d.name +
    '<span>' + joinParts([d.place, d.date, d.memory]) + '</span>';

  dish.addEventListener('mouseenter', function () { showTip(noteHtml); });
  dish.addEventListener('mousemove', function (e) { moveTip(e.clientX, e.clientY); });
  dish.addEventListener('mouseleave', hideTip);
  dish.addEventListener('focus', function () {   // 키보드(Tab)로 이동할 때
    const r = dish.getBoundingClientRect();
    showTip(noteHtml);
    moveTip(r.left + r.width / 2, r.bottom);
  });
  dish.addEventListener('blur', hideTip);
  return dish;
}

// 첫 방문 때만 그림이 하나씩 놓이는 연출 (같은 창에서 다시 오면 생략)
let played = false;
try { played = sessionStorage.getItem('gt-intro') === '1'; } catch (e) {}
if (!played && !location.search) {   // 분류에서 넘어온 경우는 생략
  scene.classList.add('intro');
  scene.style.setProperty('--count', DESSERTS.length);
  try { sessionStorage.setItem('gt-intro', '1'); } catch (e) {}
}

// 식탁 위: 식탁 크기에 대한 % 위치
onTable.forEach(function (d) {
  const dish = makeDish(d);
  dish.style.left = d.x + '%';
  dish.style.top = d.y + '%';
  dish.style.width = d.size + '%';
  spin.appendChild(dish);
});

// 식탁 밖: 위치는 아래 layoutFloor()가 화면 크기에 맞춰 정함
const floorDishes = onFloor.map(function (d) {
  const dish = makeDish(d);
  dish.classList.add('floor');
  scene.appendChild(dish);
  dish.floorItem = { d: d, el: dish };
  return dish.floorItem;
});

// 3. 식탁 밖 그림 배치: 식탁과 겹치지 않는 빈 자리를 찾아 고르게 흩어 놓기
function layoutFloor() {
  const W = scene.clientWidth;

  // 좁은 화면(휴대폰): 식탁을 가운데 두고, 식탁 밖 그림을 위아래로 나눠 흩어 놓기
  if (W < 760) { layoutMobile(W); return; }
  scene.classList.remove('stacked', 'mobile');

  // 들어가자마자 한 화면에 다 보이게: 머리말 아래 남은 높이를 무대 높이로
  const H = Math.max(window.innerHeight - scene.getBoundingClientRect().top - window.scrollY - 16, 420);
  const cx = W / 2;
  const cy = H / 2;
  let T = Math.min(H * 0.92, W * 0.58);   // 식탁 지름: 화면 높이에 맞춤
  let step, cells;

  // 식탁 밖 그림 자리가 모자라면 식탁을 조금씩 줄여가며 다시 찾기
  for (let k = 0; k < 20; k++) {
    step = T * 0.17;                      // 그림 한 칸 크기
    cells = [];
    for (let y = step * 0.5; y < H - step * 0.4; y += step * 0.92) {
      for (let x = step * 0.5; x < W - step * 0.4; x += step) {
        const far = Math.hypot(x - cx, y - cy) > T / 2 + step * 0.55;
        if (far) cells.push({ x: x, y: y });
      }
    }
    if (cells.length >= floorDishes.length) break;
    T *= 0.95;
  }

  scene.style.height = H + 'px';
  tableEl.style.width = T + 'px';
  tableEl.style.top = (cy - T / 2) + 'px';

  // 서로 최대한 멀리 떨어지게 자리 고르기
  const chosen = [cells[0]];
  while (chosen.length < floorDishes.length && chosen.length < cells.length) {
    let best = null;
    let bestDist = -1;
    cells.forEach(function (c) {
      if (chosen.indexOf(c) !== -1) return;
      let m = Infinity;
      chosen.forEach(function (s) { m = Math.min(m, Math.hypot(c.x - s.x, c.y - s.y)); });
      if (m > bestDist) { bestDist = m; best = c; }
    });
    chosen.push(best);
  }

  // 식탁 둘레를 따라 번호 순서대로 놓기 (시계 방향)
  chosen.sort(function (a, b) {
    return angle(a) - angle(b);
  });
  function angle(c) {
    return (Math.atan2(c.y - cy, c.x - cx) + Math.PI * 2.5) % (Math.PI * 2);
  }

  // 같은 장소끼리 이웃하게: 장소 순서대로 줄 세운 뒤 식탁 둘레 순서대로 자리 주기
  const byPlace = floorDishes.slice().sort(function (a, b) {
    const ga = PLACE_ORDER.indexOf(a.d.groups['장소']);
    const gb = PLACE_ORDER.indexOf(b.d.groups['장소']);
    return (ga < 0 ? 99 : ga) - (gb < 0 ? 99 : gb) || a.d.id - b.d.id;
  });
  byPlace.forEach(function (f, i) {
    const c = chosen[i];
    // 지그재그: 하나는 식탁 쪽으로, 하나는 바깥쪽으로 번갈아 밀기
    const dx = c.x - cx;
    const dy = c.y - cy;
    const dist = Math.hypot(dx, dy);
    const push = (i % 2 === 0 ? 0.42 : -0.3) * step;
    let x = c.x + dx / dist * push;
    let y = c.y + dy / dist * push;
    // 화면 밖으로 나가지 않게
    x = Math.min(Math.max(x, step * 0.35), W - step * 0.35);
    y = Math.min(Math.max(y, step * 0.35), H - step * 0.35);
    // 살짝 흐트러뜨리기
    x += ((f.d.id * 37) % 21 - 10) / 100 * step;
    y += ((f.d.id * 53) % 21 - 10) / 100 * step;
    f.x = x;
    f.y = y;
    f.el.style.width = (T * f.d.size / 100) + 'px';
  });

  // 겹치는 그림은 서로 살살 밀어내기 (식탁과도 겹치지 않게)
  // 그림마다 실제 차지하는 크기 (기울어진 것까지 포함한 가로·세로 반지름)
  floorDishes.forEach(function (f) {
    const w = f.el.offsetWidth;
    const h = f.el.offsetHeight || w;
    const a = (f.d.rotate || 0) * Math.PI / 180;
    f.hw = (Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a))) / 2;
    f.hh = (Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a))) / 2;
    f.r = Math.sqrt(w * h) / 2 + 6;
  });

  // 왼쪽 아래 장소 설명표 자리 (그림이 들어가지 않게)
  const sceneBox = scene.getBoundingClientRect();
  const legendEl = scene.querySelector('.legend') || document.querySelector('.legend');
  const lg = legendEl ? legendEl.getBoundingClientRect() : null;
  const legendBox = lg && lg.width ? {
    l: lg.left - sceneBox.left - 10, t: lg.top - sceneBox.top - 14,
    r: lg.right - sceneBox.left + 12, b: H
  } : null;
  const PAD_TOP = 22;   // 위쪽 용수철 줄과 번호 동그라미가 닿지 않게
  const PAD = 10;
  for (let it = 0; it < 200; it++) {
    for (let i = 0; i < floorDishes.length; i++) {
      for (let j = i + 1; j < floorDishes.length; j++) {
        const a = floorDishes[i];
        const b = floorDishes[j];
        // 실제 그림 크기(네모)로 겹침 검사: 덜 겹친 방향으로 밀어내기
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const GAP = 12;
        const ox = a.hw + b.hw + GAP - Math.abs(dx);
        const oy = a.hh + b.hh + GAP - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          if (ox < oy) {
            const sx = (dx >= 0 ? 1 : -1) * ox / 2;
            a.x -= sx; b.x += sx;
          } else {
            const sy = (dy >= 0 ? 1 : -1) * oy / 2;
            a.y -= sy; b.y += sy;
          }
        }
      }
    }
    floorDishes.forEach(function (f) {
      const dx = f.x - cx;
      const dy = f.y - cy;
      const d = Math.hypot(dx, dy);
      const min = T / 2 + Math.hypot(f.hw, f.hh) * 0.78 + 8;   // 식탁 가장자리에 걸치지 않게
      if (d < min) { f.x = cx + dx / d * min; f.y = cy + dy / d * min; }
      // 설명표와 겹치면 위나 오른쪽 중 가까운 쪽으로 빼기
      if (legendBox &&
          f.x + f.hw > legendBox.l && f.x - f.hw < legendBox.r &&
          f.y + f.hh > legendBox.t && f.y - f.hh < legendBox.b) {
        const up = f.y + f.hh - legendBox.t;
        const right = legendBox.r - (f.x - f.hw);
        if (up < right) f.y -= up; else f.x += right;
      }
      // 화면 안에, 위쪽 용수철 줄 아래로
      f.x = Math.min(Math.max(f.x, f.hw + PAD), W - f.hw - PAD);
      f.y = Math.min(Math.max(f.y, f.hh + PAD_TOP), H - f.hh - PAD);
    });
  }

  floorDishes.forEach(function (f) {
    f.el.style.left = f.x + 'px';
    f.el.style.top = f.y + 'px';
  });
}

// 휴대폰 배치: 설명표 → 위쪽 그림들 → 식탁 → 아래쪽 그림들
function layoutMobile(W) {
  scene.classList.remove('stacked');
  scene.classList.add('mobile');
  const legendEl = scene.querySelector('.legend');
  const lgH = legendEl ? legendEl.offsetHeight + 14 : 0;

  const COLS = 3;
  const cell = W / COLS;
  const rowH = cell * 0.74;
  const T = W * 0.96;

  // 같은 장소끼리 이웃하게 줄 세운 뒤 반은 위, 반은 아래
  const list = floorDishes.slice().sort(function (a, b) {
    const ga = PLACE_ORDER.indexOf(a.d.groups['장소']);
    const gb = PLACE_ORDER.indexOf(b.d.groups['장소']);
    return (ga < 0 ? 99 : ga) - (gb < 0 ? 99 : gb) || a.d.id - b.d.id;
  });
  const half = Math.ceil(list.length / 2);
  const top = list.slice(0, half);
  const bottom = list.slice(half);
  const topRows = Math.ceil(top.length / COLS);
  const bottomRows = Math.ceil(bottom.length / COLS);

  const topStart = lgH;
  const tableTop = topStart + topRows * rowH + 4;
  const bottomStart = tableTop + T + 10;
  const H = bottomStart + bottomRows * rowH + 10;

  scene.style.height = H + 'px';
  tableEl.style.width = T + 'px';
  tableEl.style.top = tableTop + 'px';

  function place(items, y0) {
    items.forEach(function (f, i) {
      const r = Math.floor(i / COLS);
      const c = i % COLS;
      // 줄마다 살짝 엇갈리고, 하나하나 조금씩 흐트러지게
      const shift = (r % 2 ? 0.16 : -0.12) * cell;
      const jx = (((f.d.id * 37) % 21) - 10) / 100 * cell;
      const jy = (((f.d.id * 53) % 21) - 10) / 60 * rowH;
      // 식탁 위 그림과 어울리는 크기로, 길쭉한 그림은 줄 높이를 넘지 않게
      let w = Math.min(cell * 0.6, T * f.d.size / 100 * 1.7);
      f.el.style.width = w + 'px';
      let h = f.el.offsetHeight || w;
      const maxH = rowH * 0.78;
      if (h > maxH) { w = w * maxH / h; f.el.style.width = w + 'px'; h = maxH; }
      let x = cell * (c + 0.5) + shift + jx;
      let y = y0 + rowH * (r + 0.5) + jy;
      x = Math.min(Math.max(x, w / 2 + 6), W - w / 2 - 6);
      y = Math.min(Math.max(y, y0 + h / 2 + 4), y0 + rowH * (r + 1) - 4);
      f.x = x; f.y = y;
      f.el.style.left = x + 'px';
      f.el.style.top = y + 'px';
    });
  }
  place(top, topStart);
  place(bottom, bottomStart);
}

layoutFloor();
window.addEventListener('load', layoutFloor);     // 그림이 다 불러와지면 크기에 맞춰 다시
window.addEventListener('resize', layoutFloor);

// 3-1. 연결선: 같은 '장소'에서 만난 그림끼리 이어서, 장소마다 다른 색 선으로
//      식탁 위·밖 상관없이 이어지고, 식탁이 돌면 끝점도 따라 움직여서 계속 다시 그림

// 색연필 질감 필터: 선 가장자리를 거칠게 흔들고, 종이 결처럼 군데군데 비게
const PENCIL_DEFS =
  '<defs>' +
    '<filter id="pencil" x="-5%" y="-5%" width="110%" height="110%">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" result="d"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency="1.4 0.6" numOctaves="2" seed="8" result="g"/>' +
      '<feColorMatrix in="g" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.75" result="m"/>' +
      '<feComposite in="d" in2="m" operator="in"/>' +
    '</filter>' +
    '<filter id="pencil-soft" x="-5%" y="-5%" width="110%" height="110%">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.7" numOctaves="1" seed="5" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="3"/>' +
    '</filter>' +
  '</defs>';

const outerSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
outerSvg.setAttribute('class', 'outer-lines');
scene.insertBefore(outerSvg, scene.children[1]);   // 식탁 위, 식탁 밖 그림 아래

const allDishes = Array.from(document.querySelectorAll('.dish'));
const legend = document.createElement('div');
legend.className = 'legend';
function dessertOf(el) { return findDessert(el.getAttribute('href').split('=')[1]); }

function center(el, base) {
  const r = (el.querySelector('img') || el).getBoundingClientRect();
  return { x: r.left + r.width / 2 - base.left, y: r.top + r.height / 2 - base.top,
           r: Math.min(r.width, r.height) * 0.42 };   // 그림 안쪽까지는 선을 안 그음
}

// 장소별로 묶고, 묶음 안에서는 가까운 그림끼리 차례로 잇는 순서 정하기 (선이 덜 엉키게)
let placeChains = [];
function buildChains() {
  const base = scene.getBoundingClientRect();
  const groups = {};
  allDishes.forEach(function (el) {
    const g = dessertOf(el).groups['장소'];
    if (!groups[g]) groups[g] = [];
    groups[g].push(el);
  });
  placeChains = Object.keys(groups).map(function (g) {
    const left = groups[g].slice();
    const pos = function (el) { return center(el, base); };
    // 번호가 가장 작은 그림에서 시작
    left.sort(function (a, b) { return dessertOf(a).id - dessertOf(b).id; });
    const order = [left.shift()];
    while (left.length) {
      const last = pos(order[order.length - 1]);
      let bi = 0;
      let bd = Infinity;
      left.forEach(function (el, i) {
        const p = pos(el);
        const d = Math.hypot(p.x - last.x, p.y - last.y);
        if (d < bd) { bd = d; bi = i; }
      });
      order.push(left.splice(bi, 1)[0]);
    }
    const color = placeColor(g);
    return { name: g, color: color, els: order };
  });
  drawLegend();
}

// 지금 선을 보여줄 장소 (평소엔 없음: 그림이나 범례에 마우스를 올리면 생김)
let activePlace = null;
let pinnedPlace = null;   // 범례를 눌러 고정한 장소
function setActive(g) {
  activePlace = g || pinnedPlace;
  scene.classList.toggle('placing', !!activePlace);
  allDishes.forEach(function (el) {
    el.classList.toggle('in-place', el.dataset.place === activePlace);
  });
  legend.querySelectorAll('a').forEach(function (a) {
    a.classList.toggle('on', a.dataset.place === activePlace);
  });
}

function drawOuterLines() {
  const base = scene.getBoundingClientRect();
  outerSvg.setAttribute('viewBox', '0 0 ' + base.width + ' ' + base.height);
  let paths = '';
  let halo = '';
  placeChains.forEach(function (c) {
    if (c.name !== activePlace) return;
    for (let i = 0; i < c.els.length - 1; i++) {
      const a = center(c.els[i], base);
      const b = center(c.els[i + 1], base);
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      if (len <= a.r + b.r) continue;
      const ux = (b.x - a.x) / len;
      const uy = (b.y - a.y) / len;
      // 손으로 그은 듯 살짝 휘게 (선마다 휘는 정도가 다름)
      const x1 = a.x + ux * a.r, y1 = a.y + uy * a.r;
      const x2 = b.x - ux * b.r, y2 = b.y - uy * b.r;
      const bend = ((i * 37 + c.els.length * 11) % 9 - 4) / 100 * len;
      const mx = (x1 + x2) / 2 - uy * bend, my = (y1 + y2) / 2 + ux * bend;
      const d = 'M' + x1 + ' ' + y1 + ' Q' + mx + ' ' + my + ' ' + x2 + ' ' + y2;
      halo += '<path class="halo" d="' + d + '"/>';                 // 체크무늬 위에서도 보이게 흰 바탕
      // 색연필은 두 번 겹쳐 그은 선: 진한 선 + 살짝 비껴간 옅은 선
      paths += '<path class="stroke" style="stroke:' + c.color + '" d="' + d + '"/>' +
               '<path class="stroke2" style="stroke:' + c.color + '" d="' + d + '" transform="translate(0.8 -0.6)"/>';
    }
  });
  outerSvg.innerHTML = PENCIL_DEFS + '<g filter="url(#pencil-soft)">' + halo + '</g>' +
                       '<g filter="url(#pencil)">' + paths + '</g>';
  requestAnimationFrame(drawOuterLines);
}

// 장소 색 설명 (왼쪽 아래 작은 쪽지): 올리면 선이 보이고, 누르면 켜둔 채 고정
function drawLegend() {
  const sorted = placeChains.slice().sort(function (a, b) {
    return PLACE_ORDER.indexOf(a.name) - PLACE_ORDER.indexOf(b.name);
  });
  legend.innerHTML = sorted.map(function (c) {
    return '<a href="#" data-place="' + c.name + '">' +
           '<i style="background:' + c.color + '"></i>' + c.name + '<em>' + c.els.length + '</em></a>';
  }).join('');
  legend.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('mouseenter', function () { setActive(a.dataset.place); });
    a.addEventListener('mouseleave', function () { setActive(null); });
    a.addEventListener('click', function (e) {   // 누르면 그 장소 선을 켜둔 채로 고정, 다시 누르면 해제
      e.preventDefault();
      pinnedPlace = pinnedPlace === a.dataset.place ? null : a.dataset.place;
      setActive(pinnedPlace);
    });
  });
}

// 그림에 마우스를 올리면 같은 장소 그림들만 선으로 이어 보여주기
allDishes.forEach(function (el) {
  el.addEventListener('mouseenter', function () { setActive(el.dataset.place); });
  el.addEventListener('mouseleave', function () { setActive(null); });
});

if (SHOW_LINES) {
  scene.appendChild(legend);
  layoutFloor();   // 설명표 자리를 피해서 다시 놓기
  buildChains();
  window.addEventListener('load', buildChains);
  window.addEventListener('resize', buildChains);
  requestAnimationFrame(drawOuterLines);
}


// 4. 쪽지: 회전하지 않는 바깥(.scene)에 하나만 두고 마우스를 따라다니게
const tip = document.createElement('div');
tip.className = 'note';
scene.appendChild(tip);

function showTip(html) {
  tip.innerHTML = html;
  tip.classList.add('show');
}

function moveTip(x, y) {
  const r = scene.getBoundingClientRect();
  tip.style.left = (x - r.left) + 'px';
  tip.style.top = (y - r.top) + 'px';
}

function hideTip() {
  tip.classList.remove('show');
}

// 4-1. 분류 보기에서 넘어왔을 때: 그 묶음만 진하게, 나머지는 흐리게
//      주소 예) index.html?장소=여행에서
const params = new URLSearchParams(location.search);
['장소', '감정', '시간'].forEach(function (key) {
  const value = params.get(key);
  if (!value) return;
  scene.classList.add('focus');
  document.querySelectorAll('.dish').forEach(function (el) {
    const id = Number(el.getAttribute('href').split('=')[1]);
    if (findDessert(id).groups[key] === value) el.classList.add('on');
  });
  const chip = document.createElement('a');
  chip.className = 'focus-chip';
  chip.href = 'index.html';
  chip.innerHTML = key + ' · <b>' + value + '</b> 만 보는 중 <span>✕ 전체 보기</span>';
  scene.parentNode.insertBefore(chip, scene);
});
