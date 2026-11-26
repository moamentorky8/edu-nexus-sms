import { NextResponse, type NextRequest } from "next/server";
import { PUBLIC_ERROR_MESSAGES } from "@/lib/security/logger";

const ALLOWED_METHODS = "GET, POST, PUT, PATCH, DELETE, OPTIONS";
const ALLOWED_HEADERS = "Content-Type, Authorization, X-Requested-With";

function parseOrigin(value: string | null | undefined): string | null {
  if (!value) {
    return null;
  }
  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

function isLocalhostOrigin(origin: string): boolean {
  try {
    const parsed = new URL(origin);
    return (
      (parsed.protocol === "http:" || parsed.protocol === "https:") &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    );
  } catch {
    return false;
  }
}

export function isOriginAllowed(origin: string): boolean {
  const configuredOrigin = parseOrigin(process.env.NEXT_PUBLIC_APP_URL);
  if (configuredOrigin && origin === configuredOrigin) {
    return true;
  }

  if (process.env.NODE_ENV !== "production" && isLocalhostOrigin(origin)) {
    return true;
  }

  return false;
}

export function buildCorsHeaders(allowedOrigin: string | null): Headers {
  const headers = new Headers();
  headers.set("Vary", "Origin");

  if (allowedOrigin) {
    headers.set("Access-Control-Allow-Origin", allowedOrigin);
    headers.set("Access-Control-Allow-Credentials", "true");
    headers.set("Access-Control-Allow-Methods", ALLOWED_METHODS);
    headers.set("Access-Control-Allow-Headers", ALLOWED_HEADERS);
  }

  return headers;
}

export function applyCorsHeaders(
  response: NextResponse,
  allowedOrigin: string | null
): NextResponse {
  const corsHeaders = buildCorsHeaders(allowedOrigin);
  corsHeaders.forEach((value, key) => {
    response.headers.set(key, value);
  });
  return response;
}

export type CorsEvaluation =
  | { allowed: true; isPreflight: boolean; allowedOrigin: string | null }
  | { allowed: false; response: NextResponse };

export function evaluateApiCors(request: NextRequest): CorsEvaluation {
  const originHeader = request.headers.get("origin");
  const refererHeader = request.headers.get("referer");
  const secFetchSite = request.headers.get("sec-fetch-site");

  const parsedOrigin = parseOrigin(originHeader);
  const parsedRefererOrigin = parseOrigin(refererHeader);

  if (originHeader !== null) {
    if (!parsedOrigin || !isOriginAllowed(parsedOrigin)) {
      return {
        allowed: false,
        response: NextResponse.json(
          { error: PUBLIC_ERROR_MESSAGES.ORIGIN_FORBIDDEN },
          { status: 403 }
        ),
      };
    }

    if (request.method === "OPTIONS") {
      return {
        allowed: true,
        isPreflight: true,
        allowedOrigin: parsedOrigin,
      };
    }

    return {
      allowed: true,
      isPreflight: false,
      allowedOrigin: parsedOrigin,
    };
  }

  if (request.method === "OPTIONS") {
    return {
      allowed: false,
      response: NextResponse.json(
        { error: PUBLIC_ERROR_MESSAGES.ORIGIN_FORBIDDEN },
        { status: 403 }
      ),
    };
  }

  if (refererHeader !== null) {
    if (!parsedRefererOrigin || !isOriginAllowed(parsedRefererOrigin)) {
      return {
        allowed: false,
        response: NextResponse.json(
          { error: PUBLIC_ERROR_MESSAGES.ORIGIN_FORBIDDEN },
          { status: 403 }
        ),
      };
    }
  }

  if (secFetchSite === "cross-site") {
    return {
      allowed: false,
      response: NextResponse.json(
        { error: PUBLIC_ERROR_MESSAGES.ORIGIN_FORBIDDEN },
        { status: 403 }
      ),
    };
  }

  return {
    allowed: true,
    isPreflight: false,
    allowedOrigin: null,
  };
}
