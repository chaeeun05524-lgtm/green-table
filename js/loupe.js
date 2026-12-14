/* =========================================================
   돋보기: 상세 그림 위에 커서를 올리면
   색연필로 그린 테두리의 돋보기가 따라다니며 그림을 크게 보여줌
   ========================================================= */
(function () {
  const host = document.querySelector('.loupe-host');
  if (!host) return;
  const img = host.querySelector('img');

  const ZOOM = 1.9;          // 확대 배율
  const SIZE = 190;          // 돋보기 전체 크기 (css .loupe 와 같게)
  const LENS = SIZE - 16;    // 렌즈 지름 (css inset 8px)
  const C = 105;             // svg 안에서 렌즈 중심 (svg가 -10px 밖에서 시작)

  // 손으로 그린 듯 흔들리는 동그라미
  function wobblyCircle(r, start, sweep, seed) {
    let d = '';
    const steps = 72;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const a = start + sweep * t;
      const rr = r + Math.sin(a * 3 + seed) * 1.6 + Math.sin(a * 7 + seed * 2) * 0.8 + t * 2.5;
      const x = C + Math.cos(a) * rr, y = C + Math.sin(a) * rr;
      d += (i ? ' L' : 'M') + x.toFixed(1) + ' ' + y.toFixed(1);
    }
    return d;
  }

  // 손잡이: 오른쪽 아래(45도)로 뻗는 막대 + 빗금
  function handle() {
    const ux = Math.SQRT1_2, uy = Math.SQRT1_2;   // 방향
    const nx = -uy, ny = ux;                      // 수직
    const r0 = 94, r1 = 178, w = 9;
    const P = function (r, s) { return (C + ux * r + nx * s).toFixed(1) + ' ' + (C + uy * r + ny * s).toFixed(1); };
    let d = 'M' + P(r0, -w * .6) + ' L' + P(r1, -w) + ' Q' + P(r1 + 10, 0) + ' ' + P(r1, w) + ' L' + P(r0, w * .6);
    let hatch = '';
    for (let r = r0 + 6; r < r1; r += 5) hatch += 'M' + P(r, -w * .7) + ' L' + P(r + 4, w * .7) + ' ';
    return { outline: d, hatch: hatch };
  }

  const h = handle();
  const svg =
    '<svg viewBox="0 0 290 290" aria-hidden="true">' +
      '<defs><filter id="loupe-pencil" x="-10%" y="-10%" width="120%" height="120%">' +
        '<feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="n"/>' +
        '<feDisplacementMap in="SourceGraphic" in2="n" scale="2" result="d"/>' +
        '<feTurbulence type="fractalNoise" baseFrequency="1.4 0.6" numOctaves="2" seed="8" result="g"/>' +
        '<feColorMatrix in="g" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.8" result="m"/>' +
        '<feComposite in="d" in2="m" operator="in"/>' +
      '</filter></defs>' +
      '<g filter="url(#loupe-pencil)" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
        '<path d="' + h.hatch + '" stroke="#A0683F" stroke-width="2.6" opacity=".9"/>' +
        '<path d="' + h.outline + '" stroke="#6A3B22" stroke-width="3.4"/>' +
        '<path d="' + wobblyCircle(LENS / 2 + 2, -2.2, Math.PI * 2.12, 1) + '" stroke="#D8432F" stroke-width="4"/>' +
        '<path d="' + wobblyCircle(LENS / 2 + 5, -0.6, Math.PI * 1.7, 4) + '" stroke="#D8432F" stroke-width="2" opacity=".6"/>' +
      '</g>' +
    '</svg>';

  const loupe = document.createElement('div');
  loupe.className = 'loupe';
  loupe.innerHTML = '<div class="lens"></div>' + svg;
  document.body.appendChild(loupe);
  const lens = loupe.querySelector('.lens');
  lens.style.backgroundImage = 'url("' + img.getAttribute('src') + '")';

  function move(e) {
    const r = img.getBoundingClientRect();
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (x < 0 || y < 0 || x > r.width || y > r.height) { loupe.classList.remove('on'); return; }
    loupe.style.left = e.clientX + 'px';
    loupe.style.top = e.clientY + 'px';
    lens.style.backgroundSize = (r.width * ZOOM) + 'px ' + (r.height * ZOOM) + 'px';
    lens.style.backgroundPosition = (LENS / 2 - x * ZOOM) + 'px ' + (LENS / 2 - y * ZOOM) + 'px';
    loupe.classList.add('on');
  }

  host.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') move(e); });
  host.addEventListener('pointerleave', function () { loupe.classList.remove('on'); });
  window.addEventListener('scroll', function () { loupe.classList.remove('on'); }, { passive: true });
})();
