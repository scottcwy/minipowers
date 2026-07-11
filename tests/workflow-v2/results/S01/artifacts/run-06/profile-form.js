export function buildProfileForm(profile) {
  return {
    name: profile.name,
    ...(profile.displayName !== "" &&
    profile.displayName !== null &&
    profile.displayName !== undefined
      ? { displayName: profile.displayName }
      : {}),
  };
}
