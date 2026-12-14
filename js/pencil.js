/* 글씨에 연필로 사각사각 쓴 결을 입히는 필터 (모든 페이지 공통)
   css에서 filter: url(#pencil-text) 로 사용 */
(function () {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  svg.innerHTML =
    '<filter id="pencil-text" x="-2%" y="-10%" width="104%" height="120%">' +
      '<feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" seed="3" result="n"/>' +
      '<feDisplacementMap in="SourceGraphic" in2="n" scale="1" result="d"/>' +
      '<feTurbulence type="fractalNoise" baseFrequency="1.6 0.9" numOctaves="2" seed="8" result="g"/>' +
      '<feColorMatrix in="g" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.2 1.75" result="m"/>' +
      '<feComposite in="d" in2="m" operator="in"/>' +
    '</filter>';
  document.body.appendChild(svg);
})();
