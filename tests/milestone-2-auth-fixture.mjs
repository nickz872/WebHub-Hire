// Integration fixture only: exercise real SSR SDK and application routes
// against an in-memory Auth/PostgREST double. No real accounts or keys.
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { request } from "@playwright/test";

const app = "http://127.0.0.1:3124";
const auth = "http://127.0.0.1:3125";
const users = new Map(["seeker", "employer", "admin", "choose"].map((label) => {
  const id = randomUUID();
  return [label, { id, email: label + "@example.invalid", aud: "authenticated", role: "authenticated", email_confirmed_at: new Date().toISOString(), app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() }];
}));
const profiles = new Map();
const tokens = new Map();
const encode = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
function session(user) {
  const now = Math.floor(Date.now() / 1000);
  const unsigned = encode({ alg: "HS256", typ: "JWT" }) + "." + encode({ sub: user.id, email: user.email, role: "authenticated", aud: "authenticated", exp: now + 3600, iat: now, session_id: randomUUID() });
  const access_token = unsigned + "." + createHmac("sha256", "fixture-only").update(unsigned).digest("base64url");
  tokens.set(access_token, user);
  return { access_token, refresh_token: randomUUID(), expires_in: 3600, expires_at: now + 3600, token_type: "bearer", user };
}
const reply = (res, status, body) => {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(body));
};
const mock = createServer(async (req, res) => {
  const url = new URL(req.url, auth);
  const token = req.headers.authorization?.replace(/^Bearer /, "");
  const user = tokens.get(token);
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : {};
  if (url.pathname === "/auth/v1/verify" || url.pathname === "/auth/v1/token") {
    const label = body.token_hash ?? body.auth_code;
    const identity = users.get(label);
    if (!identity) return reply(res, 400, { code: "otp_expired", msg: "Invalid fixture token" });
    return reply(res, 200, session(identity));
  }
  if (url.pathname === "/auth/v1/user") {
    return user ? reply(res, 200, user) : reply(res, 401, { code: "bad_jwt", msg: "Not signed in" });
  }
  if (url.pathname === "/auth/v1/logout") {
    tokens.delete(token);
    res.writeHead(204); return res.end();
  }
  if (url.pathname === "/rest/v1/profiles") {
    if (!user) return reply(res, 401, { message: "Not signed in" });
    if (req.method === "POST") {
      if (body.id !== user.id || body.email !== user.email || !["job_seeker", "employer"].includes(body.role)) return reply(res, 403, { code: "42501", message: "Forbidden" });
      if (profiles.has(user.id)) return reply(res, 409, { code: "23505", message: "Already exists" });
      const profile = { full_name: null, location: null, availability: null, ...body, onboarding_completed: false, status: "active", created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
      profiles.set(user.id, profile);
      return reply(res, 201, profile);
    }
    const profile = profiles.get(user.id);
    const rows = profile ? [profile] : [];
    const object = req.headers.accept?.includes("application/vnd.pgrst.object");
    return reply(res, 200, object && profile ? profile : rows);
  }
  return reply(res, 404, { message: "Fixture endpoint not found" });
});
await new Promise(resolve => mock.listen(3125, "127.0.0.1", resolve));
const appProcess = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "3124"], {
  env: { ...process.env, NEXT_PUBLIC_SUPABASE_URL: auth, NEXT_PUBLIC_SUPABASE_ANON_KEY: "fixture-public-key", ADMIN_EMAIL: "  ADMIN@example.invalid  " },
  stdio: ["ignore", "ignore", "inherit"],
});
const contexts = [];
try {
  for (let attempt = 0; attempt < 60; attempt++) {
    if (await fetch(app + "/api/health").then(r => r.ok).catch(() => false)) break;
    if (attempt === 59) throw Error("Fixture app did not start");
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  async function context(options = {}) {
    const c = await request.newContext({ baseURL: app, ...options });
    contexts.push(c); return c;
  }
  async function expectPath(c, path, expected) {
    const r = await c.get(path);
    assert.equal(new URL(r.url()).pathname, expected);
    assert.equal(r.status(), 200);
    return r;
  }
  const anon = await context();
  for (const path of ["/dashboard", "/dashboard/seeker", "/dashboard/employer", "/dashboard/admin"]) await expectPath(anon, path, "/login");
  for (const path of ["/auth/callback", "/auth/callback?token_hash=bad&type=email", "/auth/callback?code=bad&next=https://evil.invalid"]) {
    const r = await anon.get(path, { maxRedirects: 0 }); assert.equal(r.status(), 303); assert.equal(r.headers().location, "/login?error=callback");
  }
  for (const [label, intent, path] of [["seeker", "job_seeker", "/dashboard/seeker"], ["employer", "employer", "/dashboard/employer"]]) {
    const c = await context();
    const callback = await c.get("/auth/callback?token_hash=" + label + "&type=email&intent=" + intent + "&next=%2F%2Fevil.invalid", { maxRedirects: 0 });
    assert.equal(callback.status(), 303); assert.equal(callback.headers().location, "/dashboard");
    const dashboard = await expectPath(c, "/dashboard", path);
    assert.ok((await dashboard.text()).includes(users.get(label).email));
    assert.equal(profiles.get(users.get(label).id).role, intent);
    await expectPath(c, "/dashboard/" + (label === "seeker" ? "employer" : "seeker"), path);
    await expectPath(c, "/dashboard/admin", path);
    assert.equal((await c.get("/auth/signout", { maxRedirects: 0 })).status(), 405);
    const signedOut = await c.post("/auth/signout", { headers: { origin: app }, maxRedirects: 0 });
    assert.equal(signedOut.status(), 303); assert.equal(signedOut.headers().location, "/");
    await expectPath(c, "/dashboard", "/login");
    console.log(label + ": callback, own profile, cross-role/admin denial and sign-out passed");
  }
  const admin = await context();
  await admin.get("/auth/callback?token_hash=admin&type=email&intent=job_seeker", { maxRedirects: 0 });
  const adminPage = await expectPath(admin, "/dashboard/admin", "/dashboard/admin");
  assert.ok((await adminPage.text()).includes("Admin dashboard."));
  const chooser = await context({ storageState: { cookies: [{ name: "sb-127-auth-token-code-verifier", value: "base64-" + Buffer.from(JSON.stringify("fixture-verifier")).toString("base64url"), domain: "127.0.0.1", path: "/", expires: -1, httpOnly: false, secure: false, sameSite: "Lax" }], origins: [] } });
  const codeResult = await chooser.get("/auth/callback?code=choose", { maxRedirects: 0 });
  assert.equal(codeResult.headers().location, "/dashboard");
  const rolePage = await expectPath(chooser, "/dashboard", "/dashboard");
  assert.ok((await rolePage.text()).includes("Choose your role."));
  assert.ok(!profiles.has(users.get("choose").id));
  const actionId = (await rolePage.text()).match(/name="(\$ACTION_ID_[^"]+)"/)?.[1];
  assert.ok(actionId, "Server action input missing");
  const selection = await chooser.post("/dashboard", { multipart: { [actionId]: "", role: "employer", full_name: "Test chooser" }, headers: { origin: app }, maxRedirects: 0 });
  assert.equal(selection.status(), 303);
  await expectPath(chooser, "/dashboard", "/dashboard/employer");
  assert.equal(profiles.get(users.get("choose").id).full_name, "Test chooser");
  console.log("Admin email gate, PKCE code callback, no-intent role selection and profile creation passed");
} finally {
  for (const c of contexts) await c.dispose();
  appProcess.kill();
  await new Promise(resolve => mock.close(resolve));
}
