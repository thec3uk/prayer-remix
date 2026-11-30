import { createCookieSessionStorage } from "@remix-run/node";

// Remix no longer runs its own ChurchSuite OAuth2 client (that was a
// separate app registration from Django's own). Login now drives Django's
// allauth "headless" API directly -- see app/routes/auth.login.tsx and
// app/routes/auth.callback.tsx -- so Django's existing ChurchSuite login
// pipeline (moderator-tag detection, small-group sync) fires for every
// Remix user exactly as it already does for Django-side logins.
export const sessionStorage = createCookieSessionStorage({
  cookie: {
    name: "__c3pw",
    httpOnly: true,
    path: "/",
    sameSite: "lax",
    secrets: ["s3pwc3!"],
    secure: process.env.NODE_ENV === "production",
  },
});

export default sessionStorage;
