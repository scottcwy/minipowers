export function buildProfileForm(profile) {
  return {
    name: profile.name,
    ...(profile.displayName ? { displayName: profile.displayName } : {}),
  };
}
