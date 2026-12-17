const example = [
  {
    name: "Maya",
    place: "Film meetup",
    note: "Editor looking for short films",
  },
  { name: "Alex", place: "Workshop", note: "Sound designer" },
  { name: "Sam", place: "Alumni group", note: "Producer" },
  {
    name: "Leah",
    via: "0",
    place: "Introduction from Maya",
    note: "Festival volunteer",
  },
  {
    name: "Noah",
    via: "0",
    place: "Introduction from Maya",
    note: "Cinematographer",
  },
  {
    name: "Iris",
    via: "2",
    place: "Introduction from Sam",
    note: "Screenwriter",
  },
];
export function sourcePicker(people, index, esc) {
  // Existing entries use stable positions in the append-only contacts array.
  const exclude = new Set([Number(index)]);
  for (let pass = 0; pass < people.length; pass++) {
    let size = exclude.size;
    people.forEach((p, j) => {
      if (p.via && exclude.has(Number(p.via))) exclude.add(j);
    });
    if (size === exclude.size) break;
  }
  return (
    '<label>Introduced by<select name="via"><option value="self">Met directly</option>' +
    people
      .map((p, j) =>
        exclude.has(j)
          ? ""
          : `<option value="${j}" ${people[index]?.via === String(j) ? "selected" : ""}>${esc(p.name)} · ${esc(p.place)}</option>`,
      )
      .join("") +
    "</select></label>"
  );
}
export function network(people, esc) {
  const demo = !people.length;
  const rows = demo ? example : people;
  let nodes = [],
    links = [],
    leaf = 0,
    max = 0;
  function place(id, depth) {
    const kids = [];
    rows.forEach((p, j) => {
      if ((!p.via || p.via === "self" ? -1 : Number(p.via)) === id)
        kids.push(place(j, depth + 1));
    });
    const x = 64 + depth * 155,
      y = kids.length ? (kids[0].y + kids.at(-1).y) / 2 : 54 + leaf++ * 94;
    max = Math.max(max, x);
    for (const k of kids)
      links.push(
        `<path d="M${x} ${y} C${x + 90} ${y} ${k.x - 90} ${k.y} ${k.x} ${k.y}"/>`,
      );
    const name = id < 0 ? "You" : rows[id].name;
    const initials = name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((n) => n[0])
      .join("")
      .toUpperCase();
    const action =
      id < 0 ? "" : `data-act="${demo ? "samplePerson" : "person"}:${id}"`;
    nodes.push(
      `<${id < 0 ? "div" : "button"} ${action} class="node" style="left:${x}px;top:${y}px" title="${esc(name)}"><b class="${id < 0 ? "root" : "c" + (id % 3)}">${id < 0 ? '<img width="30" src="/logo.svg?v=2" alt="">' : esc(initials)}</b><span>${esc(name)}</span></${id < 0 ? "div" : "button"}>`,
    );
    return { x, y };
  }
  place(-1, 0);
  return `<div class="map"><div class="map-title">${demo ? "Example network" : people.length + " connection" + (people.length === 1 ? "" : "s")}</div><div class="scroll"><div class="tree" style="width:${max + 64}px;height:${leaf * 94 + 34}px"><svg height="100%" fill="none" stroke="#a0a9ea" stroke-width="2">${links.join("")}</svg>${nodes.join("")}</div></div><small>${demo ? "Sample contacts only. Add someone to start your own graph." : "Select a person to edit their notes or introduction."}</small></div>`;
}
export function samplePerson(i, show) {
  const p = example[i];
  show(p.name, "<p>Example contact · " + p.place + "</p><p>" + p.note + "</p>");
}
