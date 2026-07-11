export function renderProfileSummary(profile) {
  if (
    profile.displayName === "" ||
    profile.displayName === null ||
    profile.displayName === undefined
  ) {
    return profile.name;
  }

  return `${profile.name} (${profile.displayName})`;
}
