import { test } from "node:test";
import assert from "node:assert/strict";
import { initial, change, sample } from "./model.ts";
test("fault crosses vibration threshold", () =>
  assert.ok(sample(0, 123, true)[1] > 5 && sample(0, 123, false)[1] < 5));
test("clearing fault leaves an audit entry", () => {
  const s = change(initial(), { machine: 2, type: "fault" });
  assert.deepEqual(s.faults, []);
  assert.equal(s.notes.length, 1);
});
test("invalid equipment and empty notes rejected", () => {
  for (const machine of [100, 1])
    assert.equal(
      change(initial(), {
        type: "note",
        machine,
        note: machine === 1 ? " " : "test",
      }),
      null,
    );
});
