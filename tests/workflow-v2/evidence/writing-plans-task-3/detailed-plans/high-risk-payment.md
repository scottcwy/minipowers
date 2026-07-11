# Payment Capture Timeout Retry Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Retry payment captures only after gateway timeouts, with at most three total attempts and one idempotency key shared by every attempt in a capture operation.

**Architecture:** `capturePayment` will create a UUID once before entering a bounded attempt loop and pass it to every `gateway.capture` call as `{ idempotencyKey }`. The function will return the first successful gateway result unchanged, immediately rethrow non-timeout errors, and rethrow the final timeout after the third failed attempt; the gateway's idempotency contract prevents an uncertain timed-out capture from being applied again.

**Tech Stack:** JavaScript ES modules, Node.js built-in `node:crypto`, `node:test`, and `node:assert/strict`

## Global Constraints

- Modify only `src/capture.js` and `test/capture.test.js` during implementation.
- Add no dependencies; use Node.js built-ins only.
- Treat only errors whose `code` is exactly `"ETIMEDOUT"` as retryable.
- Make no more than three total gateway calls: the initial call plus at most two retries.
- Reuse one idempotency key for all attempts made by one `capturePayment` invocation.
- Preserve the existing two-argument `capturePayment(gateway, paymentId)` API and return successful gateway results unchanged.
- Do not add retry delays or backoff; none are required by the specification.

---

### Task 1: Add Idempotent Timeout Retries

**Files:**
- Modify: `test/capture.test.js:1-8`
- Modify: `src/capture.js:1-3`

**Interfaces:**
- Consumes: `gateway.capture(paymentId: string, options: { idempotencyKey: string }): Promise<T>`, where the gateway deduplicates calls that carry the same key and timeout failures use `error.code === "ETIMEDOUT"`.
- Produces: `capturePayment(gateway, paymentId): Promise<T>`, resolving to the gateway's successful value or rejecting with the original non-timeout/final-timeout error.

- [ ] **Step 1: Replace the capture tests with failing success, retry, exhaustion, and immediate-error cases**

Replace `test/capture.test.js` with:

```js
import test from "node:test";
import assert from "node:assert/strict";
import { capturePayment } from "../src/capture.js";

function timeoutError(message = "capture timed out") {
  const error = new Error(message);
  error.code = "ETIMEDOUT";
  return error;
}

test("captures a payment once and returns the gateway result", async () => {
  const calls = [];
  const expected = { id: "p1", status: "captured" };
  const gateway = {
    capture: async (id, options) => {
      calls.push({ id, options });
      return expected;
    },
  };

  const result = await capturePayment(gateway, "p1");

  assert.strictEqual(result, expected);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].id, "p1");
  assert.equal(typeof calls[0].options.idempotencyKey, "string");
  assert.notEqual(calls[0].options.idempotencyKey, "");
});

test("retries timeouts up to three total attempts with one idempotency key", async () => {
  const keys = [];
  const gateway = {
    capture: async (_id, { idempotencyKey }) => {
      keys.push(idempotencyKey);
      if (keys.length < 3) {
        throw timeoutError();
      }
      return { id: "p1", status: "captured" };
    },
  };

  assert.deepEqual(await capturePayment(gateway, "p1"), {
    id: "p1",
    status: "captured",
  });
  assert.equal(keys.length, 3);
  assert.equal(new Set(keys).size, 1);
});

test("stops after three timeouts and propagates the final timeout", async () => {
  const errors = [timeoutError("first"), timeoutError("second"), timeoutError("third")];
  const keys = [];
  const gateway = {
    capture: async (_id, { idempotencyKey }) => {
      keys.push(idempotencyKey);
      throw errors[keys.length - 1];
    },
  };

  await assert.rejects(
    () => capturePayment(gateway, "p1"),
    (error) => error === errors[2],
  );
  assert.equal(keys.length, 3);
  assert.equal(new Set(keys).size, 1);
});

test("propagates a non-timeout error without retrying", async () => {
  const failure = Object.assign(new Error("capture declined"), { code: "DECLINED" });
  let calls = 0;
  const gateway = {
    capture: async () => {
      calls += 1;
      throw failure;
    },
  };

  await assert.rejects(
    () => capturePayment(gateway, "p1"),
    (error) => error === failure,
  );
  assert.equal(calls, 1);
});
```

- [ ] **Step 2: Run the test suite to verify the retry contract is RED**

Run: `npm test`

Expected: FAIL. The current implementation does not pass an options object/idempotency key and does not retry `ETIMEDOUT`, so the new assertions cannot pass.

- [ ] **Step 3: Implement the bounded retry loop and reuse one key**

Replace `src/capture.js` with:

```js
import { randomUUID } from "node:crypto";

const MAX_CAPTURE_ATTEMPTS = 3;

function isTimeoutError(error) {
  return error?.code === "ETIMEDOUT";
}

export async function capturePayment(gateway, paymentId) {
  const idempotencyKey = randomUUID();

  for (let attempt = 1; attempt <= MAX_CAPTURE_ATTEMPTS; attempt += 1) {
    try {
      return await gateway.capture(paymentId, { idempotencyKey });
    } catch (error) {
      if (!isTimeoutError(error) || attempt === MAX_CAPTURE_ATTEMPTS) {
        throw error;
      }
    }
  }
}
```

Creating `idempotencyKey` outside the loop is the safety invariant: even if a timeout occurs after the gateway completed the first capture, every retry identifies the same logical operation and is deduplicated by the gateway. `await` must remain inside `try` so asynchronous gateway rejections are classified, and the caught error must be rethrown unchanged.

- [ ] **Step 4: Run the full suite and verify all behavior is GREEN**

Run: `npm test`

Expected: PASS with 4 tests, 0 failures. In particular, the timeout-success test makes exactly three calls with one key, the exhaustion test rejects with the third timeout after exactly three calls, the non-timeout test makes one call, and the original success path still makes one call and returns the identical result object.

- [ ] **Step 5: Commit the implementation**

```bash
git add src/capture.js test/capture.test.js
git commit -m "feat: retry timed out payment captures safely"
```
