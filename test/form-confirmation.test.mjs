import test from "node:test";
import assert from "node:assert/strict";
import { h, page } from "./support/dom.mjs";

async function fill(tag, attrs, onEvent = () => {}) {
  const el = h(tag, { "aria-label": "Draft", ...attrs });
  el.focus = () => {};
  el.dispatchEvent = () => onEvent(el);
  const { send, ref } = page(el);
  const id = await ref("Draft");
  const result = await send("form_input", { ref: id, value: "private" });
  assert.ok(result.startsWith(id + ": "));
  return result.slice(id.length + 2);
}

test("form confirmation compares the immediate value without echoing either string", async () => {
  for (const tag of ["input", "textarea"]) {
    assert.equal(await fill(tag, {}), "value matched immediately after change.");
    assert.equal(await fill(tag, {}, (el) => (el.value = "other\ntext")), "value differed immediately after change.");
    assert.equal(await fill(tag, {}, (el) => (el.isConnected = false)), "field removed, value unverified.");
  }
});

test("secret fields keep the generic response even when listeners change type", async () => {
  assert.equal(await fill("input", { autocomplete: "one-time-code" }), "value set.");
  assert.equal(await fill("input", { type: "password" }, (el) => (el.attrs.type = "text")), "value set.");
  assert.equal(await fill("input", {}, (el) => (el.attrs.type = "password")), "value set.");
});
