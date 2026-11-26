import { z } from "zod";
import { ROLE_DASHBOARD_PATHS } from "@/lib/auth/roles";
import { PERMISSION_KEYS } from "@/lib/security/permissions";

export function sanitizeInput(value: string): string {
  return value
    .replace(/\0/g, "")
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/(?:javascript|vbscript):/gi, "")
    .replace(/data:text\/html/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function sanitizedString(options?: {
  min?: number;
  max?: number;
  minMessage?: string;
  maxMessage?: string;
}) {
  const min = options?.min ?? 1;
  const max = options?.max ?? 255;

  return z
    .string()
    .transform((val) => sanitizeInput(val))
    .pipe(
      z
        .string()
        .min(min, options?.minMessage ?? "هذا الحقل مطلوب")
        .max(max, options?.maxMessage ?? `الحد الأقصى هو ${max} حرفاً`)
    );
}

export const emailSchema = z
  .string()
  .transform((val) => sanitizeInput(val).toLowerCase())
  .pipe(
    z
      .string()
      .min(1, "يرجى إدخال البريد الإلكتروني")
      .max(254, "البريد الإلكتروني طويل جداً")
      .email("صيغة البريد الإلكتروني غير صحيحة")
  );

export const strongPasswordSchema = z
  .string()
  .min(8, "كلمة المرور يجب أن لا تقل عن 8 أحرف")
  .max(128, "كلمة المرور طويلة جداً")
  .regex(/[A-Z]/, "يجب أن تحتوي كلمة المرور على حرف كبير واحد على الأقل")
  .regex(/[a-z]/, "يجب أن تحتوي كلمة المرور على حرف صغير واحد على الأقل")
  .regex(/[0-9]/, "يجب أن تحتوي كلمة المرور على رقم واحد على الأقل")
  .regex(
    /[^A-Za-z0-9]/,
    "يجب أن تحتوي كلمة المرور على رمز خاص واحد على الأقل"
  );

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, "يرجى إدخال كلمة المرور")
    .max(128, "كلمة المرور غير صالحة"),
});

export const userRoleSchema = z.enum(["admin", "teacher", "student", "parent"]);

export const createUserSchema = z.object({
  full_name: sanitizedString({
    min: 2,
    max: 120,
    minMessage: "الاسم الكامل يجب أن لا يقل عن حرفين",
  }),
  email: emailSchema,
  password: strongPasswordSchema,
  role: userRoleSchema,
  phone: z
    .string()
    .optional()
    .nullable()
    .transform((val) => (val ? sanitizeInput(val) : null)),
});

export const permissionKeySchema = z.enum(PERMISSION_KEYS);

export const permissionsListSchema = z
  .array(permissionKeySchema)
  .transform((items) => Array.from(new Set(items)));

export const createUserWithPermissionsSchema = createUserSchema.extend({
  permissions: permissionsListSchema,
});

export const updateUserPermissionsSchema = z.object({
  userId: z.string().uuid("معرف المستخدم غير صالح"),
  permissions: permissionsListSchema,
});

export const userIdSchema = z.string().uuid("معرف المستخدم غير صالح");

export const deleteUserOutputSchema = z.object({
  userId: z.string().uuid(),
});

const optionalSafeUrlSchema = z
  .string()
  .optional()
  .nullable()
  .transform((val) => {
    if (!val) return null;
    const cleaned = sanitizeInput(val);
    return cleaned || null;
  })
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "الرابط يجب أن يبدأ بـ http:// أو https://" }
  );

export const saveAttendanceSchema = z.object({
  class_subject_id: z.string().uuid("معرف المادة غير صالح"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "صيغة التاريخ غير صالحة"),
  session_number: z.coerce
    .number()
    .int()
    .min(1, "رقم الحصة غير صالح")
    .max(12, "رقم الحصة يجب ألا يتجاوز 12"),
  records: z
    .array(
      z.object({
        student_id: z.string().uuid(),
        status: z.enum(["present", "absent", "late"]),
        note: z
          .string()
          .optional()
          .nullable()
          .transform((val) => (val ? sanitizeInput(val) : null)),
      })
    )
    .min(1, "لا يوجد طلاب لتسجيل الحضور"),
});

export const createLessonSchema = z.object({
  class_subject_id: z.string().uuid("يرجى اختيار المادة والفصل"),
  title: sanitizedString({
    min: 2,
    max: 160,
    minMessage: "عنوان الحصة يجب أن لا يقل عن حرفين",
  }),
  description: z
    .string()
    .optional()
    .nullable()
    .transform((val) => (val ? sanitizeInput(val) : null)),
  video_url: optionalSafeUrlSchema,
  file_url: optionalSafeUrlSchema,
});

export const createAssignmentSchema = z.object({
  class_subject_id: z.string().uuid("يرجى اختيار المادة والفصل"),
  title: sanitizedString({
    min: 2,
    max: 160,
    minMessage: "عنوان الأسيمنت يجب أن لا يقل عن حرفين",
  }),
  description: z
    .string()
    .optional()
    .nullable()
    .transform((val) => (val ? sanitizeInput(val) : null)),
  deadline: z.string().min(1, "يرجى تحديد آخر موعد للتسليم"),
  max_score: z.coerce
    .number()
    .min(1, "الدرجة القصوى يجب أن تكون 1 على الأقل")
    .max(1000, "الدرجة القصوى كبيرة جداً"),
  file_url: optionalSafeUrlSchema,
});

export const saveGradesSchema = z.object({
  class_subject_id: z.string().uuid("معرف المادة غير صالح"),
  records: z
    .array(
      z.object({
        student_id: z.string().uuid(),
        coursework: z.coerce.number().min(0).max(1000),
        midterm: z.coerce.number().min(0).max(1000),
        final_exam: z.coerce.number().min(0).max(1000),
      })
    )
    .min(1, "لا توجد درجات للحفظ"),
});

export const sendWarningSchema = z.object({
  student_id: z.string().uuid("يرجى اختيار الطالب"),
  title: sanitizedString({
    min: 2,
    max: 160,
    minMessage: "عنوان الإنذار يجب أن لا يقل عن حرفين",
  }),
  message: sanitizedString({
    min: 4,
    max: 1000,
    minMessage: "نص الرسالة يجب أن لا يقل عن 4 أحرف",
  }),
  severity: z.enum(["note", "warning", "summon"]),
});

export const updatePasswordSchema = z.object({
  newPassword: strongPasswordSchema,
});

export const publicProfileSchema = z.object({
  id: z.string().uuid(),
  full_name: z.string().transform((val) => sanitizeInput(val)),
  role: userRoleSchema,
});

export const adminSessionProfileSchema = publicProfileSchema.extend({
  permissions: z
    .array(z.string())
    .nullable()
    .optional()
    .transform((val) =>
      Array.isArray(val)
        ? val.filter((item): item is z.infer<typeof permissionKeySchema> =>
            permissionKeySchema.safeParse(item).success
          )
        : []
    ),
});

export const adminUserRowSchema = z.object({
  id: z.string().uuid(),
  full_name: z.string().transform((val) => sanitizeInput(val)),
  email: z
    .string()
    .nullable()
    .transform((val) => (val ? sanitizeInput(val).toLowerCase() : null)),
  phone: z
    .string()
    .nullable()
    .transform((val) => (val ? sanitizeInput(val) : null)),
  role: userRoleSchema,
  permissions: z
    .array(z.string())
    .nullable()
    .optional()
    .transform((val) =>
      Array.isArray(val)
        ? Array.from(
            new Set(
              val.filter(
                (item): item is z.infer<typeof permissionKeySchema> =>
                  permissionKeySchema.safeParse(item).success
              )
            )
          )
        : []
    ),
  created_at: z.string().nullable(),
});

export const updatePermissionsOutputSchema = z.object({
  userId: z.string().uuid(),
  permissions: permissionsListSchema,
});

export const loginRedirectSchema = z.object({
  redirectTo: z.enum([
    ROLE_DASHBOARD_PATHS.admin,
    ROLE_DASHBOARD_PATHS.teacher,
    ROLE_DASHBOARD_PATHS.student,
    ROLE_DASHBOARD_PATHS.parent,
  ]),
});

export const healthOutputSchema = z.object({
  status: z.literal("ok"),
  timestamp: z.string(),
});

export function validateOutput<TSchema extends z.ZodTypeAny>(
  schema: TSchema,
  data: unknown
): z.output<TSchema> {
  return schema.parse(data);
}
