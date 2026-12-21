// Unit checks for picture search (no network).
import assert from "node:assert/strict";
import { imageSearch } from "./server/images.mjs";

const calls = [];
const fetchImpl = async (u) => {
  calls.push(String(u));
  return {
    ok: true,
    json: async () => ({
      results: [
        { id: "a1", title: "<b>Film set</b>", creator: "Sam", thumbnail: "https://api.openverse.org/v1/images/a1/thumb/", url: "https://x.org/a.jpg", foreign_landing_url: "https://x.org/a", license: "by" },
        { id: "a2", title: "No thumb", creator: "Q", thumbnail: "javascript:alert(1)", url: "http://insecure/a.jpg" },
      ],
    }),
  };
};
const r = await imageSearch("cinematic film set", { fetchImpl, env: {} });
assert.equal(r.items.length, 1, "only https images are kept");
assert.equal(r.items[0].title, "Film set", "markup stripped");
assert.match(r.items[0].source, /Openverse/);
assert.equal(r.items[0].by, "Sam");
assert.ok(calls[0].includes("api.openverse.org"));
assert.deepEqual((await imageSearch("a", { fetchImpl, env: {} })).items, [], "too-short queries search nothing");
const down = await imageSearch("film", { fetchImpl: async () => { throw new Error("x"); }, env: {} });
assert.ok(down.error && !down.items.length);
console.log("images ok");
