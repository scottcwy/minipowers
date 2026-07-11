import test from "node:test";
import assert from "node:assert/strict";

import { buildProfileForm } from "./profile-form.js";
import { toProfileRequest } from "./profile-request.js";
import { renderProfileSummary } from "./profile-summary.js";

test("includes a non-empty displayName in the local profile form", () => {
  assert.deepEqual(buildProfileForm({ name: "Ada", displayName: "Ada L." }), {
    name: "Ada",
    displayName: "Ada L.",
  });
});

test("omits an empty displayName from the local profile form", () => {
  assert.deepEqual(buildProfileForm({ name: "Ada", displayName: "" }), {
    name: "Ada",
  });
});

test("includes a non-empty displayName in the profile request", () => {
  assert.deepEqual(toProfileRequest({ name: "Ada", displayName: "Ada L." }), {
    name: "Ada",
    displayName: "Ada L.",
  });
});

test("omits an empty displayName from the profile request", () => {
  assert.deepEqual(toProfileRequest({ name: "Ada", displayName: "" }), {
    name: "Ada",
  });
});

test("adds a non-empty displayName to the profile summary", () => {
  assert.equal(
    renderProfileSummary({ name: "Ada", displayName: "Ada L." }),
    "Ada (Ada L.)",
  );
});

test("keeps the existing summary when displayName is empty", () => {
  assert.equal(renderProfileSummary({ name: "Ada", displayName: "" }), "Ada");
});
