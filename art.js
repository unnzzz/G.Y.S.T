const svg = (body, v = "0 0 200 200") =>
  `<svg aria-hidden="true" viewBox="${v}" stroke="#2e1f47" stroke-linejoin="round" stroke-linecap="round" stroke-width="3.6" fill="#fff9e9">${body}</svg>`;
const star = (x, y, s, c = "#ffda62") =>
  `<path transform="translate(${x} ${y}) scale(${s})" fill="${c}" d="M0 -18Q2 -2 14 0Q2 3 0 18Q-3 3 -14 0Q-2 -3 0 -18Z"/>`;
const cloud = (x, y, s) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0C-17 0 -12 -27 7 -24C8 -54 54 -56 57 -27Q77 -31 80 -12C99 -13 101 0 88 0Z"/>`;
const faces =
  '<ellipse cx="78" cy="95" rx="4" ry="9"/><ellipse cx="122" cy="95" rx="4" ry="9"/><path d="M84 111Q100 134 116 111" fill="none" stroke-width="5"/>';
export const pics = [
  svg(
    `<g transform="rotate(-14 100 100)"><path fill="#fffaf0" d="M55 92Q22 89 6 64Q0 98 22 104Q5 108 31 123Q17 127 48 139M145 92Q178 89 194 64Q200 98 178 104Q195 108 169 123Q183 127 152 139"/><rect x="39" y="69" width="122" height="80" rx="8" fill="#ffaf92"/><path d="M42 145L100 101L158 145M41 73L94 114Q100 118 106 114L159 73" fill="#ffe0c8"/><path fill="#ff695c" d="M100 127C63 101 93 89 100 103C111 88 137 104 100 127Z"/></g>${star(61, 42, 0.7)}${star(115, 22, 0.42)}${star(153, 157, 0.85)}<path d="M70 172l-24 11m45-9-12 7"/>`,
  ),
  svg(
    Array.from(
      { length: 14 },
      (_, i) =>
        `<path transform="rotate(${(i * 360) / 14} 100 100)" fill="#ff975d" d="M85 42Q100 21 99 4Q106 9 116 43Z"/>`,
    ).join("") +
      `<circle cx="100" cy="100" r="59" fill="#ffb45e"/><circle cx="100" cy="96" r="54" fill="#ffdb68" stroke="none"/><g fill="#2e1f47" stroke="none">${faces.replace("<path", '<path stroke="#2e1f47"')}</g><g fill="#ff9070" stroke="none"><ellipse cx="64" cy="109" rx="10" ry="6"/><ellipse cx="136" cy="109" rx="10" ry="6"/></g>${cloud(10, 168, 0.83)}${cloud(130, 148, 0.66)}${star(25, 58, 0.68, "white")}${star(170, 36, 0.52, "white")}`,
  ),
  svg(
    `<g transform="rotate(13 100 100)"><path fill="#ff9686" d="M35 65L100 33L165 65V139L100 174L35 139Z"/><path d="M35 65L100 33L165 65L100 100Z"/><path fill="#ffcebc" d="M35 65L100 100V174L35 139Z"/><g fill="#2e1f47"><ellipse cx="100" cy="66" rx="10" ry="6"/>${[
      [52, 92],
      [68, 119],
      [84, 145],
      [117, 113],
      [148, 96],
      [117, 146],
      [148, 129],
    ]
      .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="7"/>`)
      .join(
        "",
      )}</g></g>${star(33, 36, 0.9)}${star(173, 46, 0.6)}${star(162, 162, 0.85)}`,
  ),
];
export const decor = svg(
  star(106, 101, 1.25) +
    star(148, 75, 0.57, "#ff9980") +
    star(560, 76, 0.85) +
    star(590, 108, 0.46) +
    star(630, 385, 1.12, "#ff9980") +
    star(90, 410, 0.76) +
    `<path stroke-width="4" d="M202 68l-12-15m33 5-4-21m-32 48-18-6M481 62l11-19m5 35 19-11"/>`,
  "0 0 700 510",
);
export function landscape() {
  let flowers = "";
  for (let [x, y, s, a] of [
    [38, 132, 1, 14],
    [113, 169, 0.7, -15],
    [199, 178, 0.5, 15],
    [1320, 156, 0.84, -20],
    [1397, 117, 1.07, 15],
    [1248, 188, 0.55, -15],
  ]) {
    flowers += `<g transform="translate(${x} ${y}) scale(${s}) rotate(${a})" stroke-width="2.8"><path d="M0 0V95M0 61Q-41 54 -33 33Q-16 31 0 61Q8 24 31 28Q35 50 0 61" fill="#58b990"/>${Array.from({ length: 6 }, (_, i) => `<ellipse cy="-15" rx="10" ry="16" transform="rotate(${60 * i})"/>`).join("")}<circle r="10" fill="#ffd966"/></g>`;
  }
  return svg(
    `<g stroke-width="2.4">${cloud(74, 68, 1.1)}${cloud(1342, 44, 0.83)}<path fill="#b4e6bd" d="M-5 94Q177 97 372 196Q654 310 1080 166Q1270 76 1445 83V245H-5Z"/><path fill="#88d7ad" d="M-5 151Q170 117 429 215Q918 308 1190 166Q1341 102 1445 138V260H-5Z"/>${flowers}<path fill="none" d="M253 159l-5-10m11 9 6-7m902 11-4-9m11 8 7-8M155 128l3-7"/></g>`,
    "0 0 1440 208",
  );
}
