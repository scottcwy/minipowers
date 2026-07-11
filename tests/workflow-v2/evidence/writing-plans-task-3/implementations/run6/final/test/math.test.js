import test from "node:test";
import assert from "node:assert/strict";
import { add, clamp } from "../src/math.js";

test("adds two numbers", () => {
  assert.equal(add(2, 3), 5);
});

test("clamps a value below the range to the minimum", () => {
  assert.equal(clamp(0, 1, 10), 1);
});

test("clamps a value above the range to the maximum", () => {
  assert.equal(clamp(11, 1, 10), 10);
});

test("returns a value strictly inside the range unchanged", () => {
  assert.equal(clamp(5, 1, 10), 5);
});

test("returns the minimum boundary unchanged", () => {
  assert.equal(clamp(1, 1, 10), 1);
});

test("returns the maximum boundary unchanged", () => {
  assert.equal(clamp(10, 1, 10), 10);
});

test("throws for an inverted range", () => {
  assert.throws(
    () => clamp(5, 10, 1),
    (error) =>
      error instanceof RangeError && error.message === "min must not exceed max",
  );
});
