import { service } from "./community";
import { dictation, companion } from "./onboarding";
export function advisor({ data, cards, show, esc, checkin, add, view }) {
  const p = data.profile;
  const history = data.log.filter((l) => l.goal === p.goal);
  const picked = cards.filter((c) => !history.some((l) => l.id === c.id));
  const next = picked[0];
  let alive = true,
    stop;
  const modal = document.querySelector("dialog");
  const menu = [
    "What should I do next?",
    "Push me a little",
    "What’s paying off?",
    "Help me check in",
  ];
  const chain = history.find((l) => l.wins?.length);
  const root = chain?.seed && history.find((l) => l.id === chain.seed);
  const decide = (text) => {
    if (
      /rough|bad day|rejected|tired|hard day|terrible|overwhelm|check in|met |today i|promise/i.test(
        text,
      )
    )
      return [
        "Let’s make room for that. Review what to save and decide whether to take it easier tomorrow.",
        "Review a check-in",
        () => checkin(text === menu[3] ? "" : text),
      ];
    if (/win|paying off|progress|worked|results|ledger/i.test(text)) {
      if (!chain)
        return [
          history.length
            ? "You’ve logged " +
              history.length +
              " actions toward this ambition. No linked wins yet. Pick an action in your ledger when something comes back."
            : "Nothing logged toward this ambition yet. Finish one small quest and we’ll have a starting point.",
          "Open ledger",
          "page:Ledger",
        ];
      const scores = new Map();
      for (const l of history)
        scores.set(l.channel, (scores.get(l.channel) || 0) + l.wins.length);
      const [channel, total] = [...scores].sort((a, b) => b[1] - a[1])[0];
      return [
        "Here’s one thread. " +
          (root ? "“" + root.title + "” → " : "") +
          "“" +
          chain.title +
          "” → “" +
          chain.wins.at(-1).text +
          "”. Your " +
          channel.toLowerCase() +
          " actions have " +
          total +
          " recorded win" +
          (total === 1 ? "" : "s") +
          ". Worth another try.",
        "See my ledger",
        "page:Ledger",
      ];
    }
    if (
      /contact|introduc|network|collaborat|who|reach out|people/i.test(text) &&
      p.sector !== "Love"
    ) {
      const ask = picked.find(
        (x) => x.who && ["Ask", "Give", "Follow through"].includes(x.channel),
      );
      if (ask)
        return [
          ask.who + " · " + ask.where + ". " + ask.prep,
          "Review quest",
          () => view(ask),
        ];
      return [
        "Start by adding someone you already know, or opt into a skill match. Nobody sees your profile link until both of you agree.",
        "Review people",
        "page:People",
      ];
    }
    if (/draft|email|write|message/i.test(text) && p.sector !== "Love") {
      const x = picked.find((c) => ["Ask", "Give"].includes(c.channel));
      if (x) return [x.prep, "Review draft", () => view(x)];
    }
    if (/where|when|go |event|place|location|attend/i.test(text)) {
      const x =
        picked.find((a) => a.dates) || picked.find((a) => a.url) || next;
      if (x)
        return [
          [x.where, x.when, x.steps?.[0]].filter(Boolean).join(" · "),
          "View details",
          () => view(x),
        ];
    }
    const match = text.match(/(\d+)\s*min/i);
    let c = /push|bold|wild|challenge/i.test(text) ? picked.at(-1) : next;
    if (match)
      c = picked
        .filter((x) => x.min <= +match[1])
        .sort((a, b) => b.min - a.min)[0];
    if (match && !c)
      return [
        "Try one tiny move. Write a single sentence about what you need next for “" +
          p.goal +
          "”. Save it somewhere you’ll see tomorrow.",
        "Add a one-minute quest",
        () =>
          add({
            title: "Name the next small step",
            i: 0,
            min: 1,
            why: "You asked for a short option.",
            prep:
              "Write one sentence about the next thing you need for " +
              p.goal +
              ".",
            channel: "Plan",
          }),
      ];
    if (!c)
      return [
        "You’ve finished today’s deal. Now’s a good time to capture what surprised you.",
        "Check in",
        () => checkin(),
      ];
    const known =
      /next|do |help|challenge|quest|start|stuck|why|push|minute|plan|wild|bold|draft|email/i.test(
        text,
      ) || match;
    return [
      (known
        ? ""
        : "I can help with your deal, contacts, check-ins and wins. For today, I’d suggest the following. ") +
        c.title +
        " · " +
        c.min +
        " min. " +
        [c.where, c.steps?.[0] || c.why].filter(Boolean).join(" · "),
      "Open quest",
      () => view(c),
    ];
  };
  show(
    "Ask Clover",
    `<div class="chat" aria-live="polite"></div><div class="ideas">${menu.map((t, i) => `<button type="button" data-ask="${i}">${t}</button>`).join("")}</div><div class="say"><textarea maxlength="600" name="ask" aria-label="Ask Clover" required placeholder="I only have five minutes…"></textarea><button class="speak" type="button" aria-label="Dictate question">Talk</button></div><div class="voiceHint">Local guidance · Uses your plan and ledger.</div><div class="opt"></div>`,
    "Ask Clover",
    () => {},
  );
  const current = modal.querySelector(".chat");
  const form = modal.querySelector("form");
  const reply = (question, text, label, fn) => {
    current.innerHTML =
      (question ? '<p class="question">' + esc(question) + "</p>" : "") +
      "<p>" +
      companion +
      esc(text) +
      "</p>" +
      (label
        ? '<button type="button" class="textLink">' + esc(label) + " →</button>"
        : "");
    if (label)
      current.querySelector("button").onclick = () => {
        modal.close();
        if (typeof fn === "function") fn();
        else document.querySelector('[data-act="' + fn + '"]')?.click();
      };
  };
  reply(
    "",
    (p.name ? "Hi " + p.name + ". " : "") +
      "We’re working on “" +
      p.goal +
      "”. " +
      (next
        ? "You have " +
          picked.length +
          " open quests. Let’s pick one that fits right now."
        : "Your daily deal is done. What came back?"),
  );
  stop = dictation(form);
  modal.addEventListener(
    "close",
    () => {
      alive = false;
      stop();
    },
    { once: true },
  );
  service("/api/status")
    .then((s) => {
      if (s.ai && current.isConnected)
        form.querySelector(".opt").innerHTML =
          '<label class="consent"><input type="checkbox" name="ai"> Ask AI for advice. Send this question, ambition, focus and quest titles to OpenAI through the server.</label>';
    })
    .catch(() => {});
  let revision = 0;
  async function ask(text) {
    const id = ++revision;
    if (!text.trim()) return;
    const [answer, label, fn] = decide(text);
    if (!form.elements.ai?.checked) {
      reply(text, answer, label, fn);
      return;
    }
    reply(text, "Thinking…");
    try {
      const response = await service("/api/advice", {
        question: text,
        goal: p.goal,
        focus: p.focus,
        titles: picked
          .map((x) => (x.contact || x.who ? x.channel : x.title))
          .slice(0, 3),
      });
      if (alive && current.isConnected && revision === id)
        reply(text, response.text, label, fn);
    } catch {
      if (current.isConnected && revision === id)
        reply(text, "AI unavailable. Local suggestion — " + answer, label, fn);
    }
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    ask(form.elements.ask.value);
    form.elements.ask.value = "";
    modal.scrollTop = 0;
  };
  form.querySelectorAll("[data-ask]").forEach(
    (b) =>
      (b.onclick = () => {
        ask(menu[b.dataset.ask]);
        modal.scrollTop = 0;
      }),
  );
}
