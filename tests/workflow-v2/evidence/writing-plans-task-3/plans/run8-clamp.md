# Clamp Compact Implementation Plan

**Goal:** Add an exported numeric `clamp` helper with explicit invalid-range handling while preserving the existing `add` API and behavior.

**Files:** Modify `src/math.js` and `test/math.test.js`.

**Behavior / acceptance criteria:** `clamp(value, min, max)` returns `min` when `value < min`, returns `max` when `value > max`, and otherwise returns `value`, including values exactly equal to either bound. When `min > max`, it throws `RangeError("min must not exceed max")`. Equal bounds are valid. The existing exported `add(a, b)` function and its test continue to work unchanged.

**Implementation outline or key signatures:** In `src/math.js`, retain `add` and add `export function clamp(value, min, max)`. Check `min > max` first and throw the exact `RangeError`; then use ordered lower-bound and upper-bound comparisons, falling through to the original value.

**Test cases / RED expectation:** Update the named import in `test/math.test.js` to include `clamp`. Add focused `node:test` cases covering below-min, above-max, interior, exact-boundary, equal-bound, and inverted-bound inputs; assert both the error type and exact message. Keep the existing addition test. The first `npm test` run should fail because `src/math.js` does not yet export `clamp`.

**Verification commands and expected result:** Run `npm test` after adding tests to confirm RED, then after implementation run `npm test` again; expect all clamp cases and the pre-existing add test to pass with zero failures.

**Risks:** None identified.
