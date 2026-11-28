// Starts the ChurchSuite login on allauth headless's browser client, using its
// documented "sub-domain routing" setup: the API (api.prayer.<domain>) sets its
// session and CSRF cookies on prayer.<domain>, so this page can read the CSRF
// cookie and Remix later receives the session cookie.
//
// The page first fetches allauth's browser config, which makes Django set the
// CSRF cookie, then does a real full-page form POST (not a fetch) to the
// provider redirect, which responds with a redirect straight to ChurchSuite.
//
// callback_url is built from a fixed, operator-configured origin
// (APP_URL), not the incoming request's Host header -- trusting the Host
// header here would let an attacker redirect the completed login to a
// domain they control.
import { allauthUrl } from "~/utils/allauth-url";

export const loader = async () => {
  const apiUrl = process.env.API_URL;
  const appUrl = process.env.APP_URL;
  if (!apiUrl || !appUrl) {
    throw new Error("API_URL and APP_URL must be set");
  }

  const config = {
    configUrl: allauthUrl(apiUrl, "/config"),
    redirectUrl: allauthUrl(apiUrl, "/auth/provider/redirect"),
    callbackUrl: `${appUrl.replace(/\/+$/, "")}/auth/callback`,
  };

  const html = `<!doctype html>
<html>
  <head><title>Signing in&hellip;</title></head>
  <body>
    <p id="status">Signing in&hellip;</p>
    <script>
      (function (config) {
        function csrfCookie() {
          var match = document.cookie.match(/(?:^|;\\s*)csrftoken=([^;]+)/);
          return match ? decodeURIComponent(match[1]) : "";
        }
        fetch(config.configUrl, { credentials: "include" })
          .then(function () {
            var token = csrfCookie();
            if (!token) throw new Error("no csrf cookie");
            var form = document.createElement("form");
            form.method = "POST";
            form.action = config.redirectUrl;
            var fields = {
              provider: "churchsuite",
              process: "login",
              callback_url: config.callbackUrl,
              csrfmiddlewaretoken: token,
            };
            Object.keys(fields).forEach(function (name) {
              var input = document.createElement("input");
              input.type = "hidden";
              input.name = name;
              input.value = fields[name];
              form.appendChild(input);
            });
            document.body.appendChild(form);
            form.submit();
          })
          .catch(function () {
            document.getElementById("status").innerHTML =
              'Sorry, we couldn\\'t start sign-in. <a href="/">Return home</a>.';
          });
      })(${JSON.stringify(config).replace(/</g, "\\u003c")});
    </script>
  </body>
</html>`;

  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
};
