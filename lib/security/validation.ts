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

export const userRoleSchema = z.enum([
  "super_admin",
  "admin",
  "teacher",
  "student",
  "parent",
]);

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

export const createUserWithPermissionsSchema = createUserSchema
  .extend({
    permissions: permissionsListSchema,
    class_id: z
      .string()
      .uuid("يرجى اختيار الفصل الدراسي للطالب")
      .nullable()
      .optional(),
    student_ids: z.array(z.string().uuid()).optional().default([]),
  })
  .superRefine((data, ctx) => {
    if (data.role === "student" && !data.class_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["class_id"],
        message: "يرجى اختيار الفصل الدراسي للطالب",
      });
    }
  });

export const updateStudentClassSchema = z.object({
  studentId: z.string().uuid("معرف الطالب غير صالح"),
  classId: z.string().uuid("يرجى اختيار الفصل الدراسي"),
});

export const updateParentStudentsSchema = z.object({
  parentId: z.string().uuid("معرف ولي الأمر غير صالح"),
  studentIds: z
    .array(z.string().uuid("معرف الطالب غير صالح"))
    .transform((items) => Array.from(new Set(items))),
});

export const assignTeacherClassSubjectSchema = z.object({
  teacherId: z.string().uuid("معرف المدرس غير صالح"),
  classId: z.string().uuid("يرجى اختيار الفصل"),
  subjectId: z.string().uuid("يرجى اختيار المادة الدراسية"),
});

export const gradeSubmissionSchema = z.object({
  submissionId: z.string().uuid("معرف التسليم غير صالح"),
  score: z.coerce.number().min(0, "الدرجة لا يمكن أن تكون سالبة").max(1000),
  feedback: z
    .string()
    .optional()
    .nullable()
    .transform((val) => (val ? sanitizeInput(val) : null)),
});

export const updateUserPermissionsSchema = z.object({
  userId: z.string().uuid("معرف المستخدم غير صالح"),
  permissions: permissionsListSchema,
});

export const userIdSchema = z.string().uuid("معرف المستخدم غير صالح");

export const recordIdSchema = z.string().uuid("المعرف غير صالح");

export const createAcademicYearSchema = z.object({
  name: sanitizedString({
    min: 2,
    max: 100,
    minMessage: "اسم السنة الدراسية يجب أن لا يقل عن حرفين",
  }),
  is_active: z.boolean(),
});

export const toggleAcademicYearSchema = z.object({
  id: recordIdSchema,
  is_active: z.boolean(),
});

export const createGradeSchema = z.object({
  name: sanitizedString({
    min: 2,
    max: 100,
    minMessage: "اسم الصف الدراسي يجب أن لا يقل عن حرفين",
  }),
});

export const createClassSchema = z.object({
  name: sanitizedString({
    min: 1,
    max: 100,
    minMessage: "اسم الفصل مطلوب",
  }),
  grade_id: z.string().uuid("يرجى اختيار الصف الدراسي"),
  academic_year_id: z.string().uuid("يرجى اختيار السنة الدراسية"),
});

export const subjectStageSchema = z.enum([
  "All",
  "Primary",
  "Preparatory",
  "Secondary",
]);

export const subjectTrackSchema = z.enum(["General", "Science", "Arts"]);

export const subjectCodeSchema = z
  .string()
  .transform((val) => sanitizeInput(val).toUpperCase())
  .pipe(
    z
      .string()
      .min(2, "كود المادة يجب أن لا يقل عن حرفين")
      .max(20, "كود المادة يجب أن لا يتجاوز 20 حرفاً")
      .regex(
        /^[A-Z0-9_-]+$/,
        "كود المادة يجب أن يحتوي على حروف إنجليزية وأرقام أو (-) فقط"
      )
  );

export const createSubjectSchema = z.object({
  code: subjectCodeSchema,
  name: sanitizedString({
    min: 2,
    max: 120,
    minMessage: "اسم المادة الدراسية يجب أن لا يقل عن حرفين",
  }),
  stage: subjectStageSchema,
  track: subjectTrackSchema,
  is_graded: z.boolean(),
  grade_ids: z
    .array(z.string().uuid("معرف الصف غير صالح"))
    .optional()
    .default([])
    .transform((items) => Array.from(new Set(items))),
});

export const updateSubjectSchema = z.object({
  id: recordIdSchema,
  code: subjectCodeSchema,
  name: sanitizedString({
    min: 2,
    max: 120,
    minMessage: "اسم المادة الدراسية يجب أن لا يقل عن حرفين",
  }),
  stage: subjectStageSchema,
  track: subjectTrackSchema,
  is_graded: z.boolean(),
});

export const syncGradeSubjectsSchema = z.object({
  grade_id: z.string().uuid("يرجى اختيار الصف الدراسي"),
  subject_ids: z
    .array(z.string().uuid("معرف المادة غير صالح"))
    .transform((items) => Array.from(new Set(items))),
});

export const tuitionPaymentStatusSchema = z.enum([
  "Paid",
  "Partial",
  "Pending",
  "Overdue",
]);

export const upsertTuitionPaymentSchema = z
  .object({
    id: z.string().uuid("معرف الفاتورة غير صالح").optional().nullable(),
    student_id: z.string().uuid("يرجى اختيار الطالب"),
    academic_year: sanitizedString({
      min: 4,
      max: 20,
      minMessage: "يرجى إدخال السنة الدراسية",
      maxMessage: "السنة الدراسية طويلة جداً",
    }),
    fee_type: sanitizedString({
      min: 2,
      max: 50,
      minMessage: "يرجى تحديد نوع الرسوم",
      maxMessage: "نوع الرسوم طويل جداً",
    }),
    total_amount: z.coerce
      .number()
      .positive("إجمالي الرسوم يجب أن يكون أكبر من صفر")
      .max(10_000_000, "المبلغ الإجمالي كبير جداً"),
    paid_amount: z.coerce
      .number()
      .min(0, "المبلغ المدفوع لا يمكن أن يكون سالباً")
      .max(10_000_000, "المبلغ المدفوع كبير جداً"),
    status: tuitionPaymentStatusSchema.optional().default("Pending"),
    payment_method: sanitizedString({
      min: 2,
      max: 30,
      minMessage: "يرجى اختيار طريقة الدفع",
      maxMessage: "طريقة الدفع طويلة جداً",
    }),
    payment_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "صيغة تاريخ الدفع غير صالحة"),
    notes: z
      .string()
      .optional()
      .nullable()
      .transform((val) => (val ? sanitizeInput(val) : null)),
  })
  .superRefine((data, ctx) => {
    if (data.paid_amount > data.total_amount) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["paid_amount"],
        message: "المبلغ المدفوع لا يمكن أن يتجاوز إجمالي الرسوم",
      });
    }
  });

export const assignClassSubjectSchema = z.object({
  class_id: z.string().uuid("يرجى اختيار الفصل"),
  subject_id: z.string().uuid("يرجى اختيار المادة الدراسية"),
  teacher_id: z.string().uuid("يرجى اختيار المدرس"),
});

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
  is_suspended: z
    .boolean()
    .nullable()
    .optional()
    .transform((val) => Boolean(val)),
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

export const toggleUserSuspensionSchema = z.object({
  userId: z.string().uuid("معرف المستخدم غير صالح"),
  isSuspended: z.boolean(),
});

export const permanentDeleteUserSchema = z.object({
  userId: z.string().uuid("معرف المستخدم غير صالح"),
  confirmation: z.literal("DELETE", {
    errorMap: () => ({ message: "يجب كتابة كلمة DELETE للتأكيد" }),
  }),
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
  is_suspended: z
    .boolean()
    .nullable()
    .optional()
    .transform((val) => Boolean(val)),
  class_id: z.string().uuid().nullable().optional().default(null),
  class_label: z.string().nullable().optional().default(null),
  linked_student_ids: z.array(z.string().uuid()).optional().default([]),
  linked_student_names: z.array(z.string()).optional().default([]),
  teacher_assignments: z
    .array(
      z.object({
        id: z.string().uuid(),
        class_id: z.string().uuid(),
        subject_id: z.string().uuid(),
        label: z.string(),
      })
    )
    .optional()
    .default([]),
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
    ROLE_DASHBOARD_PATHS.super_admin,
    ROLE_DASHBOARD_PATHS.admin,
    ROLE_DASHBOARD_PATHS.teacher,
    ROLE_DASHBOARD_PATHS.student,
    ROLE_DASHBOARD_PATHS.parent,
    "/suspended",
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
