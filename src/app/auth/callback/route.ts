import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { bootstrapProfile } from "@/lib/auth";
import { parseIntent, safeNext } from "@/lib/auth-routes";

function redirectLocal(path: string) {
  const response = new NextResponse(null, { status: 303, headers: { Location: path } });
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  const intent = parseIntent(params.get("intent"));
  // Keep the validated role for a replacement link. Drop all callback credentials.
  const failure = () => redirectLocal(intent ? `/login?error=callback&intent=${intent}` : "/login?error=callback");

  if ((!code && !tokenHash) || (code && tokenHash) || (tokenHash && type !== "email" && type !== "magiclink" && type !== "signup")) return failure();
  try {
    const supabase = await createClient();
    if (!supabase) return failure();
    const result = code
      ? await supabase.auth.exchangeCodeForSession(code)
      : await supabase.auth.verifyOtp({ token_hash: tokenHash!, type: type as "email" | "magiclink" | "signup" });
    if (result.error) return failure();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return failure();
    if (intent) await bootstrapProfile(supabase, user, intent);
    return redirectLocal(safeNext(params.get("next")));
  } catch {
    return failure();
  }
}
