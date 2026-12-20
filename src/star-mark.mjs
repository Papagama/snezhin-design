// Eight rounded arms, with the same silhouette for the face and the extrusion.
const points = [];
for (let i = 0; i < 8; i++) {
  const angle = i * Math.PI / 4;
  const point = (x, y) => [
    x * Math.cos(angle) - y * Math.sin(angle),
    x * Math.sin(angle) + y * Math.cos(angle)
  ].map(n => +n.toFixed(2)).join(' ');
  points.push(`L${point(-12, -69)} Q${point(-12, -75)} ${point(-6, -75)}
    L${point(6, -75)} Q${point(12, -75)} ${point(12, -69)}
    L${point(12, -33)} Q${point(12, -29)} ${point(14.83, -31.83)}`);
}
const outline = 'M-12 -33 ' + points.join(' ') + ' Z';

export function starMark(id) {
  return `<svg class="hero-mark" viewBox="-82 -82 164 164" aria-hidden="true" focusable="false">
    <defs>
      <path id="${id}-shape" d="${outline}"/>
      <linearGradient id="${id}-side" x1="0" y1="0" x2="1" y2=".55">
        <stop stop-color="#96310e"/><stop offset=".4" stop-color="#692008"/>
        <stop offset=".72" stop-color="#842707"/><stop offset="1" stop-color="#aa3911"/>
      </linearGradient>
      <linearGradient id="${id}-rim" x1=".22" y1="0" x2=".72" y2="1">
        <stop stop-color="#ffbb83"/><stop offset=".32" stop-color="#ef793e"/>
        <stop offset=".65" stop-color="#ab380e"/><stop offset="1" stop-color="#6e1d04"/>
      </linearGradient>
      <linearGradient id="${id}-glaze" x1=".15" y1="0" x2=".7" y2="1">
        <stop stop-color="#ffad69" stop-opacity=".56"/><stop offset=".48" stop-color="#ff803a" stop-opacity="0"/>
        <stop offset=".65" stop-color="#8b2100" stop-opacity="0"/><stop offset="1" stop-color="#7b2005" stop-opacity=".32"/>
      </linearGradient>
    </defs>
    <g transform="rotate(-10) scale(.94 .91) translate(-5 -7)">
      <g fill="url(#${id}-side)" stroke="url(#${id}-side)" stroke-width="1">
        ${Array.from({length: 14}, (_, i) => `<use href="#${id}-shape" x="${(14-i)*.55}" y="${14-i}"/>`).join('')}
      </g>
      <use href="#${id}-shape" fill="currentColor" stroke="url(#${id}-rim)" stroke-width="3.5"/>
      <use href="#${id}-shape" fill="url(#${id}-glaze)"/>
    </g>
  </svg>`;
}
