import { NextResponse } from "next/server";

export const PUBLIC_ERROR_MESSAGES = {
  GENERIC: "حدث خطأ غير متوقع، يرجى المحاولة لاحقاً",
  UNAUTHORIZED: "غير مصرح لك بالوصول",
  FORBIDDEN: "ليس لديك صلاحية تنفيذ هذا الإجراء",
  ORIGIN_FORBIDDEN: "غير مصرح بالوصول من هذا المصدر",
  RATE_LIMITED: "تم تجاوز الحد المسموح من الطلبات، يرجى المحاولة بعد قليل",
  LOGIN_RATE_LIMITED:
    "تم تجاوز الحد المسموح لمحاولات تسجيل الدخول، يرجى الانتظار دقيقة ثم المحاولة مجدداً",
  INVALID_CREDENTIALS: "البريد الإلكتروني أو كلمة المرور غير صحيحة",
  VALIDATION_FAILED: "البيانات المدخلة غير صالحة",
} as const;

const SENSITIVE_KEY_PATTERN =
  /(password|token|secret|authorization|cookie|service_role|api_?key)/i;

function sanitizeMetadata(
  metadata?: Record<string, unknown>
): Record<string, unknown> | undefined {
  if (!metadata) {
    return undefined;
  }

  const sanitized: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) {
      sanitized[key] = "[REDACTED]";
      continue;
    }

    if (value && typeof value === "object" && !Array.isArray(value)) {
      sanitized[key] = sanitizeMetadata(value as Record<string, unknown>);
      continue;
    }

    sanitized[key] = value;
  }

  return sanitized;
}

function serializeError(error: unknown): Record<string, unknown> {
  if (error instanceof Error) {
    const errorWithCode = error as Error & { code?: unknown; status?: unknown };
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
      ...(errorWithCode.code !== undefined ? { code: errorWithCode.code } : {}),
      ...(errorWithCode.status !== undefined
        ? { status: errorWithCode.status }
        : {}),
    };
  }

  if (error && typeof error === "object") {
    return sanitizeMetadata(error as Record<string, unknown>) ?? {
      value: "[Object]",
    };
  }

  return { message: String(error) };
}

export function logServerError(
  context: string,
  error: unknown,
  metadata?: Record<string, unknown>
): void {
  const entry = {
    level: "error",
    timestamp: new Date().toISOString(),
    context,
    error: serializeError(error),
    ...(metadata ? { metadata: sanitizeMetadata(metadata) } : {}),
  };

  console.error(JSON.stringify(entry));
}

export function createSafeErrorResponse(
  context: string,
  error: unknown,
  options?: {
    status?: number;
    publicMessage?: string;
    headers?: HeadersInit;
    metadata?: Record<string, unknown>;
  }
): NextResponse {
  logServerError(context, error, options?.metadata);

  return NextResponse.json(
    {
      error: options?.publicMessage ?? PUBLIC_ERROR_MESSAGES.GENERIC,
    },
    {
      status: options?.status ?? 500,
      headers: options?.headers,
    }
  );
}
