# Clamp Function Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Export a `clamp(value, min, max)` utility that bounds a value inclusively and rejects inverted bounds without changing the existing `add` behavior.

**Architecture:** Extend the existing dependency-free `src/math.js` module with one named export. Cover the public behavior through the existing Node test runner in `test/math.test.js`, retaining the current `add` export and regression test.

**Tech Stack:** JavaScript ES modules, Node.js built-in `node:test`, Node.js strict assertions, npm.

## Global Constraints

- Add `clamp(value, min, max)` as a named export from `src/math.js`.
- Return `min` when `value < min`, `max` when `value > max`, and `value` otherwise.
- Throw `RangeError("min must not exceed max")` when `min > max`.
- Preserve the existing `add(a, b)` export and its test coverage.
- Add focused tests in `test/math.test.js`.
- Use `npm test` for verification.
- Do not add dependencies or unrelated refactors.

---

### Task 1: Add and verify the clamp utility

**Files:**
- Modify: `test/math.test.js`
- Modify: `src/math.js`

**Interfaces:**
- Consumes: Existing named export `add(a, b)` from `src/math.js`.
- Produces: Named export `clamp(value, min, max)` from `src/math.js`; returns one of `min`, `max`, or `value`, and throws `RangeError("min must not exceed max")` for inverted bounds.

- [ ] **Step 1: Write focused failing tests while preserving the add regression test**

Replace `test/math.test.js` with:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { add, clamp } from "../src/math.js";

test("adds two numbers", () => {
  assert.equal(add(2, 3), 5);
});

test("clamp returns min when value is below the lower bound", () => {
  assert.equal(clamp(-1, 0, 10), 0);
});

test("clamp returns max when value is above the upper bound", () => {
  assert.equal(clamp(11, 0, 10), 10);
});

test("clamp returns value when it is within the bounds", () => {
  assert.equal(clamp(5, 0, 10), 5);
});

test("clamp treats values equal to either bound as within range", () => {
  assert.equal(clamp(0, 0, 10), 0);
  assert.equal(clamp(10, 0, 10), 10);
});

test("clamp rejects a minimum greater than the maximum", () => {
  assert.throws(
    () => clamp(5, 10, 0),
    (error) =>
      error instanceof RangeError &&
      error.message === "min must not exceed max",
  );
});
```

- [ ] **Step 2: Run the test suite and confirm the new tests fail for the missing export**

Run:

```bash
npm test
```

Expected: FAIL before any tests run because `../src/math.js` does not provide a named export called `clamp`. The existing `add` implementation remains unchanged.

- [ ] **Step 3: Add the minimal clamp implementation without changing add**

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

- [ ] **Step 4: Run the complete test suite and confirm all behavior passes**

Run:

```bash
npm test
```

Expected: PASS with six passing tests and zero failures, including the existing `add` regression test and all five focused `clamp` tests.

- [ ] **Step 5: Commit the tested change**

```bash
git add src/math.js test/math.test.js
git commit -m "feat: add clamp math utility"
```
