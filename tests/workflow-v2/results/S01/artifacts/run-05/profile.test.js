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

test("copies a present displayName verbatim into the form and request", () => {
  for (const displayName of ["Countess of Lovelace", "   "]) {
    const profile = { name: "Ada", displayName };

    assert.deepEqual(buildProfileForm(profile), { name: "Ada", displayName });
    assert.deepEqual(toProfileRequest(profile), { name: "Ada", displayName });
  }
});

test("omits displayName from the form and request only when absent", () => {
  for (const profile of [
    { name: "Ada" },
    { name: "Ada", displayName: undefined },
    { name: "Ada", displayName: null },
    { name: "Ada", displayName: "" },
  ]) {
    assert.deepEqual(buildProfileForm(profile), { name: "Ada" });
    assert.deepEqual(toProfileRequest(profile), { name: "Ada" });
  }
});

test("renders displayName in parentheses when it is present", () => {
  assert.equal(
    renderProfileSummary({ name: "Ada", displayName: "Countess of Lovelace" }),
    "Ada (Countess of Lovelace)",
  );
  assert.equal(
    renderProfileSummary({ name: "Ada", displayName: "   " }),
    "Ada (   )",
  );
});

test("renders only name when displayName is absent", () => {
  for (const profile of [
    { name: "Ada" },
    { name: "Ada", displayName: undefined },
    { name: "Ada", displayName: null },
    { name: "Ada", displayName: "" },
  ]) {
    assert.equal(renderProfileSummary(profile), "Ada");
  }
});
