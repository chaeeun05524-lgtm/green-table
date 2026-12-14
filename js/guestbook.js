/* =========================================================
   방명록: 구글 폼으로 받고, 구글 시트에서 읽어 와 쪽지로 보여줌
   ---------------------------------------------------------
   아래 GUESTBOOK 칸 4개만 채우면 작동해.
   (채우는 법은 Claude가 알려준 순서대로)
   ========================================================= */
const GUESTBOOK = {
  formId: '1FAIpQLSc85OlAWwBTwqU-Yqu6EPmRk_dOOaKU1_Xg7itHWKK-O4bxzw',  // 그린 식탁 방명록
  fields: {
    food: 'entry.329785215',    // 음식
    name: 'entry.962066648',    // 이름 (또는 별명)
    memory: 'entry.61515'       // 그 음식에 대한 기억
  },
  sheetId: '1tfi8rDQ_R4BqTfi7t2wqzxqwfRN-IkwYjLhuBkJH0qM'  // 그린 식탁 방명록(응답)
};

const form = document.getElementById('gbForm');
const wall = document.getElementById('gbWall');
const msg = document.getElementById('gbMsg');
const ready = GUESTBOOK.formId && GUESTBOOK.sheetId && GUESTBOOK.fields.food;

// 글자 수
const memoryBox = form.elements.memory;
memoryBox.addEventListener('input', function () {
  document.getElementById('gbCount').textContent = memoryBox.value.length;
});

// 쪽지 하나 만들기 (적힌 글은 글자로만 넣어서 코드가 섞여도 실행되지 않게)
function note(n, i) {
  const el = document.createElement('article');
  el.className = 'gb-note' + (n.mine ? ' mine' : '');
  el.style.setProperty('--tilt', ((i * 37) % 7 - 3) * 0.7 + 'deg');
  const h = document.createElement('h3');
  h.textContent = n.food;
  const p = document.createElement('p');
  p.textContent = n.memory;
  const by = document.createElement('span');
  by.className = 'by';
  by.textContent = (n.name || '익명') + (n.date ? ' · ' + n.date : '');
  el.append(h, p, by);
  return el;
}

function render(list) {
  wall.innerHTML = '';
  if (!list.length) {
    wall.innerHTML = '<p class="gb-empty">아직 남겨진 쪽지가 없어요. 첫 번째 기억을 올려 주세요.</p>';
    return;
  }
  list.forEach(function (n, i) { wall.appendChild(note(n, i)); });
}

// 내가 방금 쓴 쪽지는 시트에 반영되기 전까지 이 브라우저에만 잠깐 보관
function myNotes() {
  try { return JSON.parse(localStorage.getItem('gt-guestbook') || '[]'); } catch (e) { return []; }
}
function saveMine(list) {
  try { localStorage.setItem('gt-guestbook', JSON.stringify(list.slice(-10))); } catch (e) {}
}

// CSV 한 줄씩 나누기 (따옴표 안 쉼표·줄바꿈 처리)
function parseCSV(text) {
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

async function load() {
  const mine = myNotes();
  if (!ready) { render(mine); return; }
  try {
    const url = 'https://docs.google.com/spreadsheets/d/' + GUESTBOOK.sheetId + '/gviz/tq?tqx=out:csv';
    const rows = parseCSV(await (await fetch(url, { cache: 'no-store' })).text());
    const head = rows.shift() || [];
    const col = function (word) { return head.findIndex(function (h) { return h.indexOf(word) !== -1; }); };
    const iT = 0, iF = col('음식'), iN = col('이름'), iM = col('기억');
    const list = rows.filter(function (r) { return r[iF] && r[iM]; }).map(function (r) {
      return { food: r[iF], name: r[iN] || '', memory: r[iM], date: (r[iT] || '').split(' ')[0] };
    }).reverse();   // 최신 글이 앞에
    // 시트에 이미 올라간 내 쪽지는 보관함에서 지우기
    const left = mine.filter(function (m) {
      return !list.some(function (n) { return n.food === m.food && n.memory === m.memory; });
    });
    saveMine(left);
    render(left.concat(list));
  } catch (e) {
    render(mine);
  }
}

form.addEventListener('submit', async function (e) {
  e.preventDefault();
  const n = {
    food: form.elements.food.value.trim(),
    name: form.elements.name.value.trim(),
    memory: form.elements.memory.value.trim()
  };
  if (!n.food || !n.memory) { msg.textContent = '음식과 기억을 적어 주세요.'; return; }
  if (!ready) { msg.textContent = '방명록을 준비하고 있어요. 조금만 기다려 주세요!'; return; }

  form.querySelector('button').disabled = true;
  const data = new FormData();
  data.append(GUESTBOOK.fields.food, n.food);
  data.append(GUESTBOOK.fields.name, n.name);
  data.append(GUESTBOOK.fields.memory, n.memory);
  try {
    await fetch('https://docs.google.com/forms/d/e/' + GUESTBOOK.formId + '/formResponse',
                { method: 'POST', mode: 'no-cors', body: data });
    n.mine = true;
    n.date = new Date().toLocaleDateString('ko-KR');
    saveMine(myNotes().concat([n]));
    form.reset();
    document.getElementById('gbCount').textContent = '0';
    msg.textContent = '쪽지를 식탁에 올려 두었어요. 고마워요!';
    load();
  } catch (err) {
    msg.textContent = '보내지 못했어요. 잠시 뒤에 다시 해 주세요.';
  }
  form.querySelector('button').disabled = false;
});

load();
