export function buildProfileForm(profile) {
  const form = { name: profile.name };

  if (
    profile.displayName !== "" &&
    profile.displayName !== null &&
    profile.displayName !== undefined
  ) {
    form.displayName = profile.displayName;
  }

  return form;
}
