const forms = ["pearl", "loop", "twist"];
export function artwork(type) {
  return `<img class="sculpture" src="/${forms[type]}.webp" alt="" draggable="false" width="520" height="520">`;
}
export const reduced = matchMedia("(prefers-reduced-motion: reduce)");
export function tiltCards(root) {
  for (const card of root.querySelectorAll(".tile")) {
    card.onpointermove = (e) => {
      if (reduced.matches || e.pointerType === "touch") return;
      const b = card.getBoundingClientRect();
      const x = (e.clientX - b.left) / b.width - 0.5,
        y = (e.clientY - b.top) / b.height - 0.5;
      card.style.transform = `perspective(950px) rotateX(${-y * 9}deg) rotateY(${x * 10}deg) translateY(-4px)`;
      card.style.setProperty("--light", 50 + x * 80 + "%");
    };
    card.onpointerleave =
      card.onpointercancel =
      card.onpointerup =
        () => {
          card.style.transform = "";
          card.style.removeProperty("--light");
        };
  }
}
export function celebrate(card) {
  if (!card || reduced.matches) return;
  const b = card.getBoundingClientRect();
  for (let i = 0; i < 14; i++) {
    const particle = document.createElement("i");
    particle.className = "confetti c" + (i % 3);
    const a = i * 2.4,
      r = 55 + i * 5;
    Object.assign(particle.style, {
      left: b.right - 36 + "px",
      top: b.top + 35 + "px",
    });
    document.body.append(particle);
    particle.animate(
      [
        { opacity: 0, transform: "scale(.2)" },
        { opacity: 1, offset: 0.15 },
        {
          opacity: 0,
          transform: `translate(${r * Math.cos(a)}px,${r * Math.sin(a) + 24}px) rotate(${180 + i * 20}deg)`,
        },
      ],
      { duration: 750 + i * 28, easing: "cubic-bezier(.16,.68,.35,1)" },
    ).onfinish = () => particle.remove();
  }
}
