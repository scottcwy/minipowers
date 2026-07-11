import path from "node:path";

export function isPathInside(root, candidate, { allowEqual = false, pathApi = path } = {}) {
  const relativePath = pathApi.relative(root, candidate);
  if (relativePath === "") return allowEqual;
  return !pathApi.isAbsolute(relativePath)
    && relativePath !== ".."
    && !relativePath.startsWith(`..${pathApi.sep}`);
}
