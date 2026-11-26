import { type NextRequest } from "next/server";
import { withApiSecurity } from "@/lib/security/api";
import { healthOutputSchema } from "@/lib/security/validation";

export async function GET(request: NextRequest) {
  return withApiSecurity(
    request,
    {
      context: "api.health.GET",
      outputSchema: healthOutputSchema,
      rateLimitKey: "api_health",
      rateLimitMax: 60,
      rateLimitWindowMs: 60_000,
    },
    async () => ({
      data: {
        status: "ok",
        timestamp: new Date().toISOString(),
      },
    })
  );
}

export async function OPTIONS(request: NextRequest) {
  return withApiSecurity(
    request,
    {
      context: "api.health.OPTIONS",
      outputSchema: healthOutputSchema,
    },
    async () => ({
      data: {
        status: "ok",
        timestamp: new Date().toISOString(),
      },
    })
  );
}
