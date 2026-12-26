// Run with Node 24: node --test tests/auth-retry.test.mjs
// Route-level tests use a local Supabase stub and the Web Response API.
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { test } from "node:test";

const replacements = new Map([
  ["next/server", "export const NextRequest = Request, NextResponse = Response;"],
  ["@/lib/supabase/server", "export const createClient = () => globalThis.hireFixture.client;"],
  ["@/lib/auth", "export const bootstrapProfile = (_,__,role) => globalThis.hireFixture.roles.push(role);"],
]);
const routes = new URL("../src/lib/auth-routes.ts", import.meta.url).href;
const hooks = registerHooks({
  resolve(name, context, resolve) {
    if (name === "@/lib/auth-routes") return { shortCircuit: true, url: routes };
    if (replacements.has(name)) {
      return { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(replacements.get(name)) };
    }
    return resolve(name, context);
  },
});
const { GET } = await import("../src/app/auth/callback/route.ts");
hooks.deregister();

function callback(params) {
  return GET({ nextUrl: new URL("/auth/callback?" + params, "https://hire.example.invalid") });
}
function check(response, expected) {
  assert.equal(response.status, 303);
  assert.equal(response.headers.get("Location"), expected);
  assert.equal(response.headers.get("Cache-Control"), "private, no-store");
  assert.equal(response.headers.get("Referrer-Policy"), "no-referrer");
}
for (const intent of ["job_seeker", "employer"]) {
  test("a failed magic link preserves only the public role for " + intent, async () => {
    const retry = "/login?error=callback&intent=" + intent;
    const query = "intent=" + intent + "&token_hash=fixture&type=email&next=%2Fhire-talent";
    globalThis.hireFixture = { client: null, roles: [] };
    check(await callback(query), retry);
    globalThis.hireFixture.client = { auth: {
      verifyOtp: async () => ({ error: new Error("expired") }),
      exchangeCodeForSession: async () => { throw new Error("offline"); },
    } };
    check(await callback(query), retry);
    check(await callback("intent=" + intent + "&code=fixture"), retry);
    assert.deepEqual(globalThis.hireFixture.roles, []);
  });
  test("a fresh link bootstraps the intended role for " + intent, async () => {
    globalThis.hireFixture = { client: { auth: {
      verifyOtp: async () => ({ error: null }),
      getUser: async () => ({ data: { user: { id: "fixture" } }, error: null }),
    } }, roles: [] };
    check(await callback("token_hash=fixture&type=email&intent=" + intent + "&next=%2Fdashboard"), "/dashboard");
    assert.deepEqual(globalThis.hireFixture.roles, [intent]);
  });
}
test("a role outside the public list never reaches the retry URL", async () => {
  globalThis.hireFixture = { client: null, roles: [] };
  for (const query of ["", "intent=admin", "intent=unknown", "intent=employer%26extra%3Dvalue"]) {
    check(await callback(query), "/login?error=callback");
  }
});
test("client initialization failure also returns a retry link", async () => {
  globalThis.hireFixture = { get client() { throw new Error("client unavailable"); } };
  check(await callback("intent=employer&code=fixture"), "/login?error=callback&intent=employer");
});
