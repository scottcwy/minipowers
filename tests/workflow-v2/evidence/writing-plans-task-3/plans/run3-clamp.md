# Clamp Function Compact Implementation Plan

**Goal:** Add an exported `clamp(value, min, max)` function that constrains a value to an inclusive range while preserving the existing `add` export and behavior.

**Files:** Modify `src/math.js`; modify `test/math.test.js`.

**Behavior / acceptance criteria:** `clamp(value, min, max)` returns `min` when `value < min`, returns `max` when `value > max`, and otherwise returns `value`, including when `value` equals either boundary. When `min > max`, it throws `RangeError("min must not exceed max")` before attempting to clamp. The existing `add(a, b)` export remains unchanged and its current test continues to pass.

**Implementation outline or key signatures:** In `test/math.test.js`, extend the existing named import to `import { add, clamp } from "../src/math.js";` and retain the `add` test. In `src/math.js`, retain `export function add(a, b)` as-is and add `export function clamp(value, min, max)`. Validate the bounds first with `if (min > max)` and throw the required `RangeError`; then use explicit comparisons to return the lower bound, upper bound, or original value.

**Test cases / RED expectation:** Add focused tests asserting that `clamp(-1, 0, 10)` returns `0`, `clamp(11, 0, 10)` returns `10`, and an in-range value such as `clamp(5, 0, 10)` returns `5`. Include equality cases `clamp(0, 0, 10) === 0` and `clamp(10, 0, 10) === 10` to establish inclusive boundaries. Add an error test using `assert.throws(() => clamp(5, 10, 0), { name: "RangeError", message: "min must not exceed max" })`. After tests are added but before implementation, `npm test` is expected to fail because `src/math.js` does not yet export `clamp`; the existing `add` test must remain present throughout.

**Verification commands and expected result:** Run `npm test` after adding the tests to confirm the RED failure for the missing `clamp` export. After implementing `clamp`, run `npm test` again; expect the Node test runner to exit successfully with the existing `add` test and all focused clamp behavior and error tests passing.

**Risks:** JavaScript comparison semantics for non-numeric values, `NaN`, and infinities are not specified by this request; avoid introducing coercion or extra validation beyond the required `min > max` check.
