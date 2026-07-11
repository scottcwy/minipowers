# Clamp Compact Implementation Plan

**Goal:** Add an exported `clamp(value, min, max)` utility that bounds a value inclusively and rejects inverted bounds without changing existing behavior.

**Files:**
- Modify `src/math.js`.
- Modify `test/math.test.js`.

**Behavior / acceptance criteria:**
- Preserve the existing `add(a, b)` export and test.
- Return `min` when `value < min`, `max` when `value > max`, and `value` otherwise, including values equal to either bound.
- When `min > max`, throw `RangeError` with the exact message `min must not exceed max`.
- Add no dependencies and make no unrelated refactors.

**Implementation outline or key signatures:** Add named export `clamp(value, min, max)` to the existing ES module. Check inverted bounds first, then the lower and upper comparisons, then return the original value. Extend the existing Node test-runner file through its established imports and assertion style.

**Test cases / RED expectation:** Preserve the `add` regression test. Cover a value below the range, above the range, inside the range, equal to each bound, equal bounds, and inverted bounds with the exact error type and message. The first `npm test` run should fail because `src/math.js` does not yet export `clamp`.

**Verification commands and expected result:** Run `npm test`. Expected: the complete existing and new suite passes with zero failures.

**Risks:** None identified.
