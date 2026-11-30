/* 영수증 모드: 그린 음식 전체를 영수증으로 */

// 영수증 페이지: 전체 목록 (품목 = 음식, 가격 대신 장소·날짜)
const receipt = document.getElementById('receipt');
const told = DESSERTS.filter(function (d) { return d.story; }).length;   // 이야기를 적은 접시 수
let rows = '';
DESSERTS.forEach(function (d) {
  rows +=
    '<a class="row" href="detail.html?id=' + d.id + '">' +
      '<span class="no">' + pad(d.id) + '</span>' +
      '<span class="item">' + d.name + '</span>' +
      '<span class="dots"></span>' +
      '<span class="where">' + d.place + '</span>' +
    '</a>' +
    (d.date ? '<div class="sub">' + d.date + (d.memory ? ' · ' + d.memory : '') + '</div>' : '');
});
receipt.innerHTML =
  '<div class="r-head">' +
    '<b>그 린 식 탁</b>' +
    '<span>GREEN TABLE</span>' +
    '<span>색연필 · 종이 · 기억</span>' +
  '</div>' +
  '<div class="r-meta"><span>NO. 001</span><span>' + todayText() + '</span></div>' +
  '<div class="r-line"></div>' +
  '<div class="row th"><span class="no">NO</span><span class="item">품목</span><span class="dots"></span><span class="where">만난 곳</span></div>' +
  '<div class="r-line"></div>' +
  rows +
  '<div class="r-line"></div>' +
  '<div class="row total"><span class="item">합계</span><span class="dots"></span><span class="where">' + DESSERTS.length + ' 접시</span></div>' +
  '<div class="row"><span class="item">적어 둔 기억</span><span class="dots"></span><span class="where">' + told + ' 개</span></div>' +
  '<div class="r-line"></div>' +
  '<p class="r-foot">다음 접시: 준비 중<br>잘 먹었습니다 :)</p>' +
  '<div class="barcode"></div>';

// 날짜 도장: 가장 최근에 기록한 날짜 (아직 없으면 오늘)
const stamp = document.getElementById('stamp');
const last = latestDate();
stamp.textContent = stampDate(last || todayText());
