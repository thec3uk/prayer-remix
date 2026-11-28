// URL of an allauth headless browser-client endpoint.
//
// Django mounts allauth's headless API at the site root (/_allauth/), while
// API_URL points at the REST API under /api. Strip that suffix so auth calls
// reach /_allauth/... rather than /api/_allauth/..., which doesn't exist.
export function allauthUrl(apiUrl: string, path: string): string {
  const base = apiUrl.replace(/\/+$/, "").replace(/\/api$/, "");
  return `${base}/_allauth/browser/v1${path}`;
}
