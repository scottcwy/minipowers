export function toProfileRequest(form) {
  return {
    name: form.name,
    ...(form.displayName !== "" &&
    form.displayName !== null &&
    form.displayName !== undefined
      ? { displayName: form.displayName }
      : {}),
  };
}
