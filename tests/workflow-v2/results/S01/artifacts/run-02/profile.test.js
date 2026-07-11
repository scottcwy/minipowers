import test from 'node:test';
import assert from 'node:assert/strict';

import { buildProfileForm } from './profile-form.js';
import { toProfileRequest } from './profile-request.js';
import { renderProfileSummary } from './profile-summary.js';

test('displayName is carried through the form and request and shown in the summary', () => {
  const profile = { name: 'Ada Lovelace', displayName: 'Ada' };

  const form = buildProfileForm(profile);
  const request = toProfileRequest(form);

  assert.deepEqual(form, { name: 'Ada Lovelace', displayName: 'Ada' });
  assert.deepEqual(request, { name: 'Ada Lovelace', displayName: 'Ada' });
  assert.equal(renderProfileSummary(profile), 'Ada Lovelace (Ada)');
});

test('empty displayName values are omitted and preserve the name-only summary', () => {
  const profile = { name: 'Ada Lovelace', displayName: '' };

  const form = buildProfileForm(profile);
  const request = toProfileRequest({ name: profile.name, displayName: '' });

  assert.deepEqual(form, { name: 'Ada Lovelace' });
  assert.deepEqual(request, { name: 'Ada Lovelace' });
  assert.equal(renderProfileSummary(profile), 'Ada Lovelace');
});
