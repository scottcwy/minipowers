import test from "node:test";
import assert from "node:assert/strict";
import { buildProfileForm } from "./profile-form.js";
import { toProfileRequest } from "./profile-request.js";
import { renderProfileSummary } from "./profile-summary.js";

test("preserves the existing name-only profile behavior", () => {
  const profile = { name: "Ada" };
  assert.deepEqual(buildProfileForm(profile), { name: "Ada" });
  assert.deepEqual(toProfileRequest(profile), { name: "Ada" });
  assert.equal(renderProfileSummary(profile), "Ada");
});

test("includes a present displayName verbatim", () => {
  const profile = { name: "Ada", displayName: "Countess of Lovelace" };

  assert.deepEqual(buildProfileForm(profile), profile);
  assert.deepEqual(toProfileRequest(profile), profile);
  assert.equal(
    renderProfileSummary(profile),
    "Ada (Countess of Lovelace)",
  );
});

test("preserves a whitespace-only displayName", () => {
  const profile = { name: "Ada", displayName: "   " };

  assert.deepEqual(buildProfileForm(profile), profile);
  assert.deepEqual(toProfileRequest(profile), profile);
  assert.equal(renderProfileSummary(profile), "Ada (   )");
});

for (const displayName of ["", null, undefined]) {
  test(`omits displayName when it is ${String(displayName)}`, () => {
    const profile = { name: "Ada", displayName };

    assert.deepEqual(buildProfileForm(profile), { name: "Ada" });
    assert.deepEqual(toProfileRequest(profile), { name: "Ada" });
    assert.equal(renderProfileSummary(profile), "Ada");
  });
}
