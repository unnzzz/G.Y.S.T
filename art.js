export const pics = ["bloom", "ring", "knot"].map(
  (form) => `<img class="object ${form}-art" alt="" src="/${form}.webp">`,
);

export function tiltCards(root) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const card of root.querySelectorAll(".tile")) {
    card.onpointermove = (e) => {
      const bounds = card.getBoundingClientRect();
      const x = (e.clientX - bounds.left) / bounds.width - 0.5;
      const y = (e.clientY - bounds.top) / bounds.height - 0.5;
      card.style.transform = `perspective(850px) rotateX(${-y * 16}deg) rotateY(${x * 16}deg)`;
      card.style.setProperty("--light", 50 + x * 70 + "%");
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
