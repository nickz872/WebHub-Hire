import { test, expect } from "@playwright/test";

test("zero-key login and entry-point intent preserve access", async ({ request }) => {
  for (const [route, intent] of [["find-work", "job_seeker"], ["hire-talent", "employer"]]) {
    const entry = await request.get("/" + route);
    expect(entry.status()).toBe(200);
    expect(await entry.text()).toContain("/login?intent=" + intent);
  }
  const response = await request.get("/login?intent=job_seeker");
  expect(response.status()).toBe(200);
  expect(await response.text()).toContain("Authentication is not configured yet");
});

test("unauthenticated dashboards never disclose dashboard content", async ({ request }) => {
  for (const path of ["/dashboard", "/dashboard/seeker", "/dashboard/employer", "/dashboard/admin"]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect([303, 307, 308]).toContain(response.status());
    const location = response.headers().location;
    expect(new URL(location, "http://127.0.0.1:3123").pathname).toBe("/login");
  }
});

test("failed sign-in keeps the public role and discards callback credentials", async ({ request }) => {
  for (const intent of ["job_seeker", "employer", "admin", "unknown"]) {
    const response = await request.get(`/auth/callback?code=invalid&intent=${intent}&next=%2Fhire-talent`, { maxRedirects: 0 });
    const valid = intent === "job_seeker" || intent === "employer";
    expect(response.status()).toBe(303);
    expect(response.headers().location).toBe(valid ? `/login?error=callback&intent=${intent}` : "/login?error=callback");
    if (valid) {
      const retry = await request.get(response.headers().location);
      expect(await retry.text()).toContain(intent === "job_seeker" ? "Sign in to find work." : "Sign in to hire talent.");
    }
  }
});

test("missing or invalid callback stays local; sign-out is POST only", async ({ request }) => {
  for (const suffix of ["", "?code=invalid&next=https%3A%2F%2Fevil.invalid", "?token_hash=invalid&type=email&next=%2F%2Fevil.invalid", "?token_hash=invalid&type=unknown"]) {
    const response = await request.get("/auth/callback" + suffix, { maxRedirects: 0 });
    expect(response.status()).toBe(303);
    const target = new URL(response.headers().location, "http://127.0.0.1:3123");
    expect(target.pathname + target.search).toBe("/login?error=callback");
    expect(target.hostname).toBe("127.0.0.1");
  }
  const signout = await request.post("/auth/signout", { maxRedirects: 0 });
  expect(signout.status()).toBe(303);
  expect(new URL(signout.headers().location, "http://127.0.0.1:3123").pathname).toBe("/");
  expect((await request.get("/auth/signout", { maxRedirects: 0 })).status()).toBe(405);
});
