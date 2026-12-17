// Each object has a local palette so the same artwork works in the deck and dialogs.
let count = 0;
function object(palette, body) {
  const id = "obj" + count++;
  const gradients = palette
    .map(
      (colors, i) =>
        `<radialGradient id="${id}g${i}" cx="35%" cy="20%" r="78%">${colors
          .split(" ")
          .map(
            (color, j, a) =>
              `<stop offset="${j / (a.length - 1)}" stop-color="#${color}"/>`,
          )
          .join("")}</radialGradient>`,
    )
    .join("");
  return `<svg aria-hidden="true" viewBox="0 0 200 200"><defs>${gradients}</defs>${body.replaceAll("@", "#" + id + "g")}</svg>`;
}
export const pics = [
  object(
    [
      "fffdd1 ffe350 ffbc00 ff9200",
      "ffffca fff089 ffd016 ffb400",
      "fff 34304b 171522",
    ],
    `
<g fill="url(@0)">${Array.from({ length: 12 }, (_, i) => `<rect x="89" y="5" width="22" height="54" rx="11" transform="rotate(${30 * i} 100 100)"/>`).join("")}</g>
<circle cx="100" cy="101" r="68" fill="url(@1)" stroke="#fff18d" stroke-width="2"/>
<g transform="rotate(-9 100 100)"><g fill="url(@2)"><ellipse cx="78" cy="90" rx="6" ry="14"/><ellipse cx="122" cy="90" rx="6" ry="14"/></g>
<path d="M76 118Q100 146 124 118" fill="none" stroke="#261c16" stroke-width="7" stroke-linecap="round"/><path d="M61 68Q72 52 95 48" fill="none" stroke="#fff" opacity=".65" stroke-width="6" stroke-linecap="round"/></g>`,
  ),
  object(
    [
      "ffffff e8f4ff 91acff",
      "ffffff f9fcff d5dfff",
      "ffd0f0 ff6794 ff1357 cc144a",
    ],
    `
<g transform="rotate(-9 100 100)"><rect x="14" y="46" width="172" height="118" rx="20" fill="url(@0)"/>
<path d="M16 150L96 86L183 150Q180 163 166 163H33Q20 163 16 150" fill="url(@1)"/>
<path d="M15 63Q15 46 34 46H166Q184 46 185 63L111 121Q100 130 89 121Z" fill="#7183bd" opacity=".4"/>
<path d="M15 59Q18 44 34 44H166Q182 44 185 59L111 114Q100 123 89 114Z" fill="url(@1)"/>
<path d="M100 137C28 91 86 65 100 92C116 65 171 91 100 137" fill="url(@2)"/><path d="M78 99Q79 92 87 91" stroke="white" stroke-width="4" fill="none" stroke-linecap="round"/></g>`,
  ),
  object(
    [
      "fff4fd ffbcea ff7fbb e65a92",
      "ffffff ffe9fa ffb4da",
      "ffc1e1 f367aa c42772",
      "491d4e 260e42 7f3566",
    ],
    `
<g transform="rotate(12 100 100)"><path fill="url(@0)" d="M20 71Q20 54 36 47L84 22Q100 14 116 22L164 47Q180 54 180 71V134Q180 148 166 155L114 181Q100 187 86 181L34 155Q20 148 20 134Z"/>
<path fill="url(@2)" d="M101 106Q101 97 113 92L166 65Q179 59 179 73V132Q179 147 166 154L114 180Q101 186 101 174Z"/>
<path fill="url(@1)" d="M32 61Q23 56 38 48L86 23Q100 16 114 23L162 48Q177 56 168 61L113 89Q100 96 87 89Z"/>
<g fill="url(@3)"><ellipse cx="100" cy="55" rx="16" ry="9"/>${[
      [40, 92],
      [60, 122],
      [80, 151],
      [122, 114],
      [159, 95],
      [122, 151],
      [159, 132],
    ]
      .map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="8" ry="11"/>`)
      .join("")}</g></g>`,
  ),
];
export const decor =
  '<div class="spark s1">✦</div><div class="spark s2">✦</div><div class="spark s3">✦</div>';
