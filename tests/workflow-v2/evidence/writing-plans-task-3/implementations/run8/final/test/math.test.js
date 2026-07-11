import test from "node:test";
import assert from "node:assert/strict";
import { add, clamp } from "../src/math.js";

test("adds two numbers", () => {
  assert.equal(add(2, 3), 5);
});

test("clamps values below the minimum", () => {
  assert.equal(clamp(-1, 0, 10), 0);
});

test("clamps values above the maximum", () => {
  assert.equal(clamp(11, 0, 10), 10);
});

test("returns values inside the range", () => {
  assert.equal(clamp(5, 0, 10), 5);
});

test("returns values exactly equal to either bound", () => {
  assert.equal(clamp(0, 0, 10), 0);
  assert.equal(clamp(10, 0, 10), 10);
});

test("allows equal bounds", () => {
  assert.equal(clamp(5, 5, 5), 5);
});

test("rejects inverted bounds", () => {
  assert.throws(
    () => clamp(5, 10, 0),
    (error) =>
      error instanceof RangeError && error.message === "min must not exceed max",
  );
});
