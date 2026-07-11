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
