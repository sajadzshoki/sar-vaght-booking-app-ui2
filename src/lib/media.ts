/**
 * Resolves the API-style media paths found in the data JSON ("/media/…") to bundled files.
 * When a real API/CDN exists, this becomes `CDN_BASE + path`.
 */
const files = import.meta.glob<string>("../assets/media/**/*.{jpg,png,webp}", {
  eager: true,
  query: "?url",
  import: "default",
});

export function mediaUrl(path: string): string {
  return files[`../assets${path}`] ?? path;
}
