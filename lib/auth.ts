// Cookie value = sha256("mv:" + APP_PASSWORD). Works in Edge middleware and Node routes.
export const AUTH_COOKIE = "mv_auth";
export async function authToken(pw: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("mv:" + pw));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
