import { createServerClient, type SetAllCookies } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import {
  ROLE_DASHBOARD_PATHS,
  isAdminRole,
  isProtectedPath,
  isUserRole,
} from "@/lib/auth/roles";
import { applyCorsHeaders, evaluateApiCors } from "@/lib/security/cors";
import { PUBLIC_ERROR_MESSAGES, logServerError } from "@/lib/security/logger";
import { hasPermission, type PermissionKey } from "@/lib/security/permissions";
import {
  createRateLimitHeaders,
  getClientIp,
  rateLimit,
} from "@/lib/security/rate-limit";
import type { Database } from "@/types/database";

const ADMIN_ROUTE_PERMISSIONS: ReadonlyArray<{
  prefix: string;
  permission: PermissionKey;
}> = [
  { prefix: "/admin/users", permission: "manage_users" },
  { prefix: "/admin/academics", permission: "manage_academics" },
  { prefix: "/admin/warnings", permission: "send_warnings" },
];

const TEACHER_ROUTE_PERMISSIONS: ReadonlyArray<{
  prefix: string;
  permission: PermissionKey;
}> = [
  { prefix: "/teacher/attendance", permission: "manage_attendance" },
  { prefix: "/teacher/lessons", permission: "manage_lessons" },
  { prefix: "/teacher/assignments", permission: "manage_assignments" },
  { prefix: "/teacher/grades", permission: "manage_grades" },
  { prefix: "/teacher/warnings", permission: "send_warnings" },
];

function matchRoutePermission(
  pathname: string,
  routes: ReadonlyArray<{ prefix: string; permission: PermissionKey }>
): PermissionKey | null {
  for (const route of routes) {
    if (pathname === route.prefix || pathname.startsWith(`${route.prefix}/`)) {
      return route.permission;
    }
  }
  return null;
}

function redirectWithCookies(
  request: NextRequest,
  supabaseResponse: NextResponse,
  destinationPath: string
) {
  const url = request.nextUrl.clone();
  url.pathname = destinationPath;
  url.search = "";

  const redirectResponse = NextResponse.redirect(url);
  supabaseResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });

  return redirectResponse;
}

function hasSupabaseEnv(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    return false;
  }
  if (url.includes("your-project-id") || key === "your-anon-key") {
    return false;
  }
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApiRoute = pathname.startsWith("/api/");
  const clientIp = getClientIp(request.headers);

  let corsOrigin: string | null = null;

  if (isApiRoute) {
    const cors = evaluateApiCors(request);
    if (!cors.allowed) {
      return cors.response;
    }

    if (cors.isPreflight) {
      const preflightResponse = new NextResponse(null, { status: 204 });
      return applyCorsHeaders(preflightResponse, cors.allowedOrigin);
    }

    corsOrigin = cors.allowedOrigin;

    const apiLimit = await rateLimit({
      key: "api",
      identifier: clientIp,
      limit: 60,
      windowMs: 60_000,
    });

    if (!apiLimit.success) {
      const limitedResponse = NextResponse.json(
        { error: PUBLIC_ERROR_MESSAGES.RATE_LIMITED },
        { status: 429, headers: createRateLimitHeaders(apiLimit) }
      );
      return applyCorsHeaders(limitedResponse, corsOrigin);
    }
  }

  if (pathname === "/login" && request.method === "POST") {
    const isServerAction = request.headers.has("next-action");
    const loginFloodLimit = await rateLimit({
      key: isServerAction ? "login_edge_action" : "login_edge_post",
      identifier: clientIp,
      limit: isServerAction ? 15 : 5,
      windowMs: 60_000,
    });

    if (!loginFloodLimit.success) {
      return NextResponse.json(
        { error: PUBLIC_ERROR_MESSAGES.LOGIN_RATE_LIMITED },
        { status: 429, headers: createRateLimitHeaders(loginFloodLimit) }
      );
    }
  }

  let supabaseResponse = NextResponse.next({
    request,
  });

  const protectedRoute = isProtectedPath(pathname);

  if (!hasSupabaseEnv()) {
    if (protectedRoute || pathname === "/") {
      return redirectWithCookies(request, supabaseResponse, "/login");
    }
    return isApiRoute
      ? applyCorsHeaders(supabaseResponse, corsOrigin)
      : supabaseResponse;
  }

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: Parameters<SetAllCookies>[0]) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    if (protectedRoute || pathname === "/") {
      return redirectWithCookies(request, supabaseResponse, "/login");
    }
    return isApiRoute
      ? applyCorsHeaders(supabaseResponse, corsOrigin)
      : supabaseResponse;
  }

  if (pathname === "/login" || pathname === "/" || pathname === "/suspended" || protectedRoute) {
    let profile: {
      role: string;
      permissions: string[] | null;
      is_suspended?: boolean | null;
    } | null = null;
    let profileError: { code?: string; message?: string } | null = null;

    const profileRes = await supabase
      .from("profiles")
      .select("role, permissions, is_suspended")
      .eq("id", user.id)
      .single();

    if (profileRes.error?.code === "42703") {
      const fallbackRes = await supabase
        .from("profiles")
        .select("role, permissions")
        .eq("id", user.id)
        .single();
      profile = fallbackRes.data
        ? { ...fallbackRes.data, is_suspended: false }
        : null;
      profileError = fallbackRes.error;
    } else {
      profile = profileRes.data;
      profileError = profileRes.error;
    }

    if (profileError) {
      logServerError("middleware.profileLookup", profileError, {
        userId: user.id,
      });
    }

    if (!profile || !isUserRole(profile.role)) {
      if (pathname !== "/login") {
        return redirectWithCookies(request, supabaseResponse, "/login");
      }
      return supabaseResponse;
    }

    if (profile.is_suspended) {
      if (pathname !== "/suspended") {
        return redirectWithCookies(request, supabaseResponse, "/suspended");
      }
      return supabaseResponse;
    }

    const dashboardPath = ROLE_DASHBOARD_PATHS[profile.role];

    if (pathname === "/suspended") {
      return redirectWithCookies(request, supabaseResponse, dashboardPath);
    }

    if (pathname === "/login" || pathname === "/") {
      return redirectWithCookies(request, supabaseResponse, dashboardPath);
    }

    if (protectedRoute) {
      if (isAdminRole(profile.role)) {
        return supabaseResponse;
      }

      const requiredAdminPermission = matchRoutePermission(
        pathname,
        ADMIN_ROUTE_PERMISSIONS
      );

      if (
        requiredAdminPermission &&
        hasPermission(profile.role, profile.permissions, requiredAdminPermission)
      ) {
        return supabaseResponse;
      }

      if (
        pathname === dashboardPath ||
        pathname.startsWith(`${dashboardPath}/`)
      ) {
        if (profile.role === "teacher") {
          const requiredTeacherPermission = matchRoutePermission(
            pathname,
            TEACHER_ROUTE_PERMISSIONS
          );
          if (
            requiredTeacherPermission &&
            !hasPermission(
              profile.role,
              profile.permissions,
              requiredTeacherPermission
            )
          ) {
            return redirectWithCookies(request, supabaseResponse, "/teacher");
          }
        }
        return supabaseResponse;
      }

      return redirectWithCookies(request, supabaseResponse, dashboardPath);
    }
  }

  return isApiRoute
    ? applyCorsHeaders(supabaseResponse, corsOrigin)
    : supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
