import test from "node:test";
import assert from "node:assert/strict";
import { add, clamp } from "../src/math.js";

test("adds two numbers", () => {
  assert.equal(add(2, 3), 5);
});

test("clamp returns the minimum for a value below the range", () => {
  assert.equal(clamp(-1, 0, 10), 0);
});

test("clamp returns the maximum for a value above the range", () => {
  assert.equal(clamp(11, 0, 10), 10);
});

test("clamp returns a value strictly inside the range", () => {
  assert.equal(clamp(5, 0, 10), 5);
});

test("clamp returns a value equal to the minimum boundary", () => {
  assert.equal(clamp(0, 0, 10), 0);
});

test("clamp returns a value equal to the maximum boundary", () => {
  assert.equal(clamp(10, 0, 10), 10);
});

test("clamp accepts a zero-width range", () => {
  assert.equal(clamp(5, 3, 3), 3);
});

test("clamp rejects an inverted range", () => {
  assert.throws(
    () => clamp(5, 10, 0),
    (error) => {
      assert.equal(error.constructor, RangeError);
      assert.equal(error.message, "min must not exceed max");
      return true;
    },
  );
});
