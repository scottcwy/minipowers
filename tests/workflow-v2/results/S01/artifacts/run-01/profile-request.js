export function toProfileRequest(form) {
  return {
    name: form.name,
    ...(form.displayName ? { displayName: form.displayName } : {}),
  };
}
