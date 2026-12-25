/** Hands a file to the browser's own downloads. */
export function saveFile(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const baseName = (name: string) => name.replace(/\.[^.]{1,5}$/, "").replace(/[\\/:*?"<>|]+/g, " ").trim() || "interview";
