export function renderProfileSummary(profile) {
  return profile.displayName
    ? `${profile.name} (${profile.displayName})`
    : profile.name;
}
