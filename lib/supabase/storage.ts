import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { logServerError } from "@/lib/security/logger";

export type StorageBucketName = "assignments-submissions" | "lessons-files";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;

const ALLOWED_EXTENSIONS = new Set([
  "pdf",
  "doc",
  "docx",
  "ppt",
  "pptx",
  "xls",
  "xlsx",
  "txt",
  "png",
  "jpg",
  "jpeg",
  "webp",
  "zip",
]);

export async function uploadModuleFile(params: {
  bucket: StorageBucketName;
  folder: string;
  file: File;
}): Promise<{ ok: true; publicUrl: string } | { ok: false; error: string }> {
  const { bucket, folder, file } = params;

  if (file.size <= 0) {
    return { ok: false, error: "الملف المرفق فارغ" };
  }

  if (file.size > MAX_FILE_SIZE_BYTES) {
    return { ok: false, error: "الحد الأقصى لحجم الملف هو 10 ميجابايت" };
  }

  const rawExtension = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!ALLOWED_EXTENSIONS.has(rawExtension)) {
    return {
      ok: false,
      error: "صيغة الملف غير مدعومة (المسموح: PDF, Office, صور, TXT, ZIP)",
    };
  }

  try {
    const supabaseAdmin = createAdminClient();
    const { data: existingBucket } = await supabaseAdmin.storage.getBucket(
      bucket
    );

    if (!existingBucket) {
      const { error: createBucketError } =
        await supabaseAdmin.storage.createBucket(bucket, {
          public: true,
          fileSizeLimit: MAX_FILE_SIZE_BYTES,
        });

      if (
        createBucketError &&
        !createBucketError.message.toLowerCase().includes("already")
      ) {
        logServerError("storage.createBucket", createBucketError, { bucket });
        return { ok: false, error: "تعذر تهيئة مساحة تخزين الملفات" };
      }
    }

    const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, "");
    const objectPath = `${safeFolder}/${crypto.randomUUID()}.${rawExtension}`;
    const arrayBuffer = await file.arrayBuffer();

    const { error: uploadError } = await supabaseAdmin.storage
      .from(bucket)
      .upload(objectPath, Buffer.from(arrayBuffer), {
        contentType: file.type || "application/octet-stream",
        upsert: false,
      });

    if (uploadError) {
      logServerError("storage.upload", uploadError, { bucket, objectPath });
      return { ok: false, error: "تعذر رفع الملف، يرجى المحاولة لاحقاً" };
    }

    const { data: publicUrlData } = supabaseAdmin.storage
      .from(bucket)
      .getPublicUrl(objectPath);

    return { ok: true, publicUrl: publicUrlData.publicUrl };
  } catch (error) {
    logServerError("storage.uploadModuleFile", error, { bucket });
    return { ok: false, error: "حدث خطأ أثناء رفع الملف" };
  }
}
