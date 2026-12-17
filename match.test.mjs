import { strict as assert } from "node:assert";
const base = process.env.BASE_URL || "http://localhost:3100";
const token = () => crypto.randomUUID() + crypto.randomUUID();
const a = token(),
  b = token();
async function call(token, action, rest = {}) {
  const res = await fetch(base + "/api/match", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, action, ...rest }),
  });
  assert.equal(res.status, 200);
  return res.json();
}
try {
  await call(a, "join", {
    offer: "Sound",
    need: "Editing",
    link: "https://example.org/sound",
  });
  const { matches } = await call(b, "join", {
    offer: "Editing",
    need: "Sound",
    link: "https://example.org/editing",
  });
  const id = matches[0].id;
  assert.equal(matches[0].link, null);
  assert.equal((await call(b, "yes", { id })).matches[0].link, null);
  const other = (await call(a, "list")).matches[0];
  assert.equal(other.link, null);
  assert.equal(
    (await call(a, "yes", { id: other.id })).matches[0].link,
    "https://example.org/editing",
  );
  assert.equal(
    (await call(b, "list")).matches[0].link,
    "https://example.org/sound",
  );
  await call(b, "no", { id });
  assert.equal((await call(a, "list")).matches.length, 0);
  console.log("Mutual consent and withdrawal passed");
} finally {
  await call(a, "leave");
  await call(b, "leave");
}
