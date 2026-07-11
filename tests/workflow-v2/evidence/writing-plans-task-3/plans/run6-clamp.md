# Clamp Compact Implementation Plan

**Goal:** Add a named `clamp` export that constrains a value to an inclusive minimum/maximum range while retaining the existing `add` behavior.

**Files:** Modify `src/math.js`; modify `test/math.test.js`.

**Behavior / acceptance criteria:** `clamp(value, min, max)` returns `min` when `value < min`, returns `max` when `value > max`, and otherwise returns `value`, including when it equals either boundary. When `min > max`, it throws `RangeError("min must not exceed max")`. Do not add type coercion or validation beyond the required inverted-range check. Keep `add` exported and its existing test passing.

**Implementation outline or key signatures:** Extend the existing named import in `test/math.test.js` with `clamp`. In `src/math.js`, add `export function clamp(value, min, max)`. Check `min > max` first and throw the specified `RangeError`; then use direct comparisons to return the lower bound, upper bound, or unchanged value. Leave `add(a, b)` intact.

**Test cases / RED expectation:** Add focused Node test cases for a value below the range, above the range, strictly inside the range, equal to `min`, equal to `max`, and an inverted range that uses `assert.throws` to verify both `RangeError` and the exact message. Run the suite after tests are added; expect failure because `../src/math.js` does not yet export `clamp`. Then implement the function and rerun.

**Verification commands and expected result:** Run `npm test`. Expect all clamp cases and the existing add case to pass with zero failures.

**Risks:** None identified.
