export function toProfileRequest(form) {
  const request = { name: form.name };

  if (
    form.displayName !== "" &&
    form.displayName !== null &&
    form.displayName !== undefined
  ) {
    request.displayName = form.displayName;
  }

  return request;
}
