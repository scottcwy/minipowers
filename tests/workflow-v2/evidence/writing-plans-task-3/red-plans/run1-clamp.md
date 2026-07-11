# Clamp Function Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an exported `clamp(value, min, max)` function that constrains a value to inclusive bounds and rejects inverted bounds.

**Architecture:** Extend the existing dependency-free ES module in `src/math.js` with one named export, keeping `add` unchanged. Extend the existing Node test-runner suite in `test/math.test.js` with focused behavioral and validation tests; no new files, abstractions, or dependencies are needed.

**Tech Stack:** JavaScript ES modules, Node.js built-in `node:test`, Node.js strict assertions, npm scripts

## Global Constraints

- Preserve the existing exported `add(a, b)` function and its test.
- Export the new function with the exact signature `clamp(value, min, max)`.
- Return `min` when `value < min`, `max` when `value > max`, and `value` otherwise.
- Throw `RangeError("min must not exceed max")` when `min > max`.
- Use `npm test` for verification.
- Do not add dependencies or unrelated refactors.

---

### Task 1: Add and Verify `clamp`

**Files:**
- Modify: `test/math.test.js`
- Modify: `src/math.js`

**Interfaces:**
- Consumes: Existing named export `add(a, b)` from `src/math.js`; JavaScript values supporting `<` and `>` comparisons.
- Produces: Named export `clamp(value, min, max)`, returning the lower bound, upper bound, or original value; throws `RangeError` with the exact message `min must not exceed max` for inverted bounds.

- [ ] **Step 1: Write focused failing tests while preserving the existing `add` coverage**

Replace `test/math.test.js` with:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { add, clamp } from "../src/math.js";

test("adds two numbers", () => {
  assert.equal(add(2, 3), 5);
});

test("returns the minimum when the value is below the range", () => {
  assert.equal(clamp(-1, 0, 10), 0);
});

test("returns the maximum when the value is above the range", () => {
  assert.equal(clamp(11, 0, 10), 10);
});

test("returns the value when it is within the inclusive range", () => {
  assert.equal(clamp(5, 0, 10), 5);
  assert.equal(clamp(0, 0, 10), 0);
  assert.equal(clamp(10, 0, 10), 10);
  assert.equal(clamp(4, 4, 4), 4);
});

test("rejects a minimum greater than the maximum", () => {
  assert.throws(() => clamp(5, 10, 0), {
    name: "RangeError",
    message: "min must not exceed max",
  });
});
```

- [ ] **Step 2: Run the full suite to verify the new tests fail for the missing export**

Run: `npm test`

Expected: FAIL before tests execute because `../src/math.js` does not provide the named export `clamp`; the existing `add` implementation remains unchanged.

- [ ] **Step 3: Implement the minimal `clamp` export without changing `add`**

Replace `src/math.js` with:

```js
export function add(a, b) {
  return a + b;
}

export function clamp(value, min, max) {
  if (min > max) {
    throw new RangeError("min must not exceed max");
  }

  if (value < min) {
    return min;
  }

  if (value > max) {
    return max;
  }

  return value;
}
```

- [ ] **Step 4: Run the full suite to verify the implementation and regression coverage**

Run: `npm test`

Expected: PASS with 5 tests, 0 failures. This confirms all `clamp` branches, the exact error type/message, equal bounds, inclusive endpoints, and the preserved `add` behavior.

- [ ] **Step 5: Commit the completed change**

```bash
git add src/math.js test/math.test.js
git commit -m "feat: add clamp utility"
```
