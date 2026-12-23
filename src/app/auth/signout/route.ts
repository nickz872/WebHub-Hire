import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseConfig } from "@/lib/supabase/config";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      const source = new URL(origin);
      if (source.host !== request.headers.get("host") || source.protocol !== request.nextUrl.protocol) {
        return new NextResponse("Forbidden", { status: 403 });
      }
    } catch {
      return new NextResponse("Forbidden", { status: 403 });
    }
  }
  const supabase = await createClient();
  try {
    if (supabase) await supabase.auth.signOut({ scope: "local" });
  } catch {
    // Even if the remote service is unavailable, remove the local session.
  }
  const response = new NextResponse(null, { status: 303, headers: { Location: "/" } });
  response.headers.set("Cache-Control", "private, no-store");
  const configuration = getSupabaseConfig();
  if (configuration) {
    const project = new URL(configuration.url).hostname.split(".")[0];
    const prefix = "sb-" + project + "-auth-token";
    for (const { name } of request.cookies.getAll()) {
      if (name === prefix || name.startsWith(prefix + ".") || name === prefix + "-code-verifier" || name.startsWith(prefix + "-code-verifier.")) {
        response.cookies.set(name, "", { path: "/", maxAge: 0, sameSite: "lax", secure: request.nextUrl.protocol === "https:" });
      }
    }
  }
  return response;
}
