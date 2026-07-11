# Clamp Compact Implementation Plan

**Goal:** Add an exported `clamp(value, min, max)` utility with validated bounds while preserving the existing `add` behavior.

**Files:** Modify `src/math.js`; modify `test/math.test.js`.

**Behavior / acceptance criteria:** `clamp` returns `min` when `value < min`, returns `max` when `value > max`, and otherwise returns `value`, including when it equals either boundary. When `min > max`, it throws `RangeError` with the exact message `min must not exceed max`. The existing `add` export and its test continue to work unchanged.

**Implementation outline or key signatures:** Export `function clamp(value, min, max)` from `src/math.js` alongside `add`. Check invalid bounds first, then compare `value` against the lower and upper bounds, falling through to return `value`; do not add dependencies or alter module configuration.

**Test cases / RED expectation:** In `test/math.test.js`, import `clamp` with `add` and add focused tests for a value below the range, above the range, strictly inside it, equal to `min`, equal to `max`, and invalid bounds. Assert the invalid-bounds case with `assert.throws`, checking both `RangeError` and the exact message. The initial `npm test` run should fail because `src/math.js` does not yet export `clamp`; after implementation, all clamp cases and the existing addition test should pass.

**Verification commands and expected result:** Run `npm test`; expect exit code 0 with every Node test passing and no failures.

**Risks:** None identified.
