import { getMissingEnvByFeature } from "@/lib/env";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(
    { ok: true, app: "webhub-hire", timestamp: new Date().toISOString(), missingEnvByFeature: getMissingEnvByFeature() },
    { status: 200, headers: { "Cache-Control": "no-store" } },
  );
}
