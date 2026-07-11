# Clamp Compact Implementation Plan

**Goal:** Export a tested `clamp(value, min, max)` utility that constrains a value to an inclusive range without changing the existing `add` behavior.

**Files:** Modify `src/math.js`; modify `test/math.test.js`.

**Behavior / acceptance criteria:** `clamp` returns `min` when `value < min`, returns `max` when `value > max`, and otherwise returns `value`, including when it equals either boundary. Validate the range before comparing the value: when `min > max`, throw `RangeError("min must not exceed max")`. A zero-width range (`min === max`) is valid. Keep `add` exported and its existing test passing.

**Implementation outline or key signatures:** In `src/math.js`, retain `export function add(a, b)` unchanged and add `export function clamp(value, min, max)`. First throw the specified `RangeError` for an inverted range; then use ordered comparisons to return the lower bound, upper bound, or original value. In `test/math.test.js`, extend the named import to include `clamp` and add focused `node:test` cases using `node:assert/strict`.

**Test cases / RED expectation:** Cover a value below the range, above the range, strictly inside it, exactly at each boundary, a zero-width range, and `assert.throws` for `min > max` checking both `RangeError` and the exact message. Run the suite before implementation; expect failure because `src/math.js` does not export `clamp`.

**Verification commands and expected result:** Run `npm test` for the RED check above, then run `npm test` after implementation; expect all clamp cases and the original add test to pass with zero failures.

**Risks:** None identified.
