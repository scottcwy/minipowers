import test from "node:test";
import assert from "node:assert/strict";
import { add, clamp } from "../src/math.js";

test("adds two numbers", () => {
  assert.equal(add(2, 3), 5);
});

test("clamps a value below the range to min", () => {
  assert.equal(clamp(0, 1, 3), 1);
});

test("clamps a value above the range to max", () => {
  assert.equal(clamp(4, 1, 3), 3);
});

test("returns a value strictly inside the range", () => {
  assert.equal(clamp(2, 1, 3), 2);
});

test("returns min when the value equals min", () => {
  assert.equal(clamp(1, 1, 3), 1);
});

test("returns max when the value equals max", () => {
  assert.equal(clamp(3, 1, 3), 3);
});

test("rejects bounds where min exceeds max", () => {
  assert.throws(
    () => clamp(2, 3, 1),
    (error) =>
      error instanceof RangeError && error.message === "min must not exceed max",
  );
});
