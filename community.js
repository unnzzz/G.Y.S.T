const base = import.meta.env.VITE_GYST_API || "";
const key = "clover.network";
export async function service(path, payload) {
  const r = await fetch(base + path, {
    method: payload ? "POST" : "GET",
    ...(payload
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      : {}),
    signal: AbortSignal.timeout(7000),
  });
  if (!r.ok) throw Error("Service unavailable");
  return r.json();
}
export async function leaveCommunity() {
  const token = localStorage.getItem(key);
  if (!token) return true;
  try {
    await service("/api/match", { token, action: "leave" });
    localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}
const skills = [
  "Directing",
  "Cinematography",
  "Editing",
  "Writing",
  "Sound",
  "Design",
  "Engineering",
  "Marketing",
  "Mentoring",
  "Photography",
  "Music",
  "Research",
];
export function community({ show, esc, feedback, person, savePerson }) {
  let token = localStorage.getItem(key);
  const select = (label, k, v) =>
    `<label>${label}<select name="${k}">${skills.map((s) => `<option ${s === v ? "selected" : ""}>${s}</option>`).join("")}</select></label>`;
  const failure = () =>
    show(
      "Collaborators unavailable",
      "<p>Connect to a GYST community server to use introductions. Your device’s personal network stays private.</p>",
    );
  const call = (action, values = {}) =>
    service("/api/match", { token, action, ...values });
  async function list(state) {
    if (!state.profile) {
      const film = /film|direct/i.test(person.goal);
      show(
        "Meet a collaborator",
        "<p>Join the 30-day directory. Others see only your skill pair until you both agree. Your public profile link is stored on the server and shared after both accept. No messages are sent.</p>" +
          select("I can offer", "offer", film ? "Directing" : "Design") +
          select(
            "I’m looking for",
            "need",
            film ? "Cinematography" : "Engineering",
          ) +
          '<label>Public professional profile<input required type="url" name="link" pattern="https://.+" placeholder="https://…"></label><label class="consent"><input required type="checkbox"> I’m 18 or older and agree to these introductions.</label>',
        "Join directory",
        async (v) => {
          try {
            token = crypto.randomUUID() + crypto.randomUUID();
            localStorage.setItem(key, token);
            await list(await call("join", v));
          } catch {
            failure();
          }
        },
      );
      return;
    }
    const { profile, matches } = state;
    show(
      "Your introductions",
      "<p>Offering " +
        esc(profile.offer) +
        " · Looking for " +
        esc(profile.need) +
        "</p><small>Visible through " +
        esc(profile.expires.slice(0, 10)) +
        ". Only matching skill pairs are suggested.</small>" +
        (matches.length
          ? matches
              .map(
                (m, i) =>
                  `<div class="panel"><b>Collaborator ${esc(m.id.slice(0, 5))}</b><p>Offers ${esc(m.offer)} · Needs ${esc(m.need)}</p>${m.link ? `<a class="textLink" target="_blank" rel="noopener noreferrer" href="${esc(m.link)}">Open their profile ↗</a><button data-save="${i}">Add to People</button>` : m.yes ? "<p>Waiting for their consent.</p>" : '<button data-accept="' + i + '">Agree to share my link</button>'} <button data-pass="${i}">${m.yes ? "Withdraw" : "Pass"}</button></div>`,
              )
              .join("")
          : "<p>No complementary matches yet. Check again when someone new joins.</p>") +
        '<button type="button" class="btn small" data-refresh>Refresh</button> <button type="button" data-leave>Leave directory</button>',
    );
    const modal = document.querySelector("dialog");
    const action = (k, fn) =>
      modal.querySelectorAll("[data-" + k + "]").forEach((b) => {
        b.type = "button";
        b.onclick = async () => {
          b.disabled = true;
          try {
            await fn(matches[b.dataset[k]]);
          } catch {
            failure();
          } finally {
            b.disabled = false;
          }
        };
      });
    action("save", (m) => {
      savePerson({
        name: "Collaborator " + m.id.slice(0, 5),
        place: "GYST",
        note: m.link,
      });
      modal.close();
      feedback("Saved in People");
    });
    action("accept", async (m) => list(await call("yes", { id: m.id })));
    action("pass", async (m) => list(await call("no", { id: m.id })));
    action("refresh", async () => list(await call("list")));
    action("leave", async () => {
      if (await leaveCommunity()) {
        modal.close();
        feedback("Directory profile removed");
      } else failure();
    });
  }
  service("/api/status")
    .then(async (status) => {
      if (!status.community) throw Error();
      await list(token ? await call("list") : {});
    })
    .catch(failure);
}
