# Clamp Compact Implementation Plan

**Goal:** Export a `clamp(value, min, max)` utility that constrains a value to the inclusive `[min, max]` range while retaining the existing `add` export.

**Files:** Modify `src/math.js`; modify `test/math.test.js`.

**Behavior / acceptance criteria:** `clamp` returns `min` when `value < min`, returns `max` when `value > max`, and otherwise returns `value`, including when `value` equals either boundary. When `min > max`, it throws `RangeError` with the exact message `min must not exceed max`. The existing `add(a, b)` export and its test continue to work unchanged.

**Implementation outline or key signatures:** In `src/math.js`, preserve `export function add(a, b)` and add `export function clamp(value, min, max)`. Validate the bounds first with `if (min > max)` and throw `new RangeError("min must not exceed max")`; then return the lower bound, upper bound, or original value according to the comparisons above. In `test/math.test.js`, extend the existing named import to include `clamp` and add focused tests without replacing the existing `add` test.

**Test cases / RED expectation:** First add assertions that cover a value below the range (`clamp(-1, 0, 10) === 0`), above the range (`clamp(11, 0, 10) === 10`), strictly inside it (`clamp(5, 0, 10) === 5`), and exactly on both inclusive boundaries (`clamp(0, 0, 10) === 0` and `clamp(10, 0, 10) === 10`). Add an invalid-bounds assertion using `assert.throws(() => clamp(5, 10, 0), { name: "RangeError", message: "min must not exceed max" })`. On the first test run, expect failure because `src/math.js` does not yet export `clamp`; after implementation, all clamp cases and the pre-existing add case must pass.

**Verification commands and expected result:** Run `npm test` after adding the tests to confirm the RED failure caused by the missing `clamp` export. Run `npm test` again after implementing `clamp`; expect exit code 0 with every test passing and no regressions in the existing add test.

**Risks:** JavaScript comparison behavior for non-numeric values is outside the requested contract; do not add coercion, type validation, dependencies, or unrelated refactoring.
