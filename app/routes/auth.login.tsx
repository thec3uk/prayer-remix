// Starts the ChurchSuite login via Django's allauth headless API, instead
// of Remix's own (now-removed) separate OAuth2 client. This has to be a
// real full-page browser POST navigation, not a fetch -- the endpoint
// responds with an HTTP redirect straight to ChurchSuite's authorize URL.
//
// callback_url is built from a fixed, operator-configured origin
// (APP_URL), not the incoming request's Host header -- trusting the Host
// header here would let an attacker redirect the completed login to a
// domain they control.
export const loader = async () => {
  const apiUrl = process.env.API_URL;
  const appUrl = process.env.APP_URL;
  if (!apiUrl || !appUrl) {
    throw new Error("API_URL and APP_URL must be set");
  }

  const redirectEndpoint = `${apiUrl}/_allauth/app/v1/auth/provider/redirect`;
  const callbackUrl = `${appUrl}/auth/callback`;

  const html = `<!doctype html>
<html>
  <head><title>Signing in&hellip;</title></head>
  <body>
    <form id="churchsuite-login" method="POST" action="${escapeHtml(redirectEndpoint)}">
      <input type="hidden" name="provider" value="churchsuite" />
      <input type="hidden" name="process" value="login" />
      <input type="hidden" name="callback_url" value="${escapeHtml(callbackUrl)}" />
      <noscript>
        <button type="submit">Continue to ChurchSuite</button>
      </noscript>
    </form>
    <script>document.getElementById("churchsuite-login").submit();</script>
  </body>
</html>`;

  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
