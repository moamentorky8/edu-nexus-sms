import { redirect } from "next/navigation";
import { ShieldOff } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { ROLE_DASHBOARD_PATHS, isUserRole } from "@/lib/auth/roles";
import { LogoutButton } from "@/components/auth/LogoutButton";

export const dynamic = "force-dynamic";

export default async function SuspendedAccountPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const profileRes = await supabase
    .from("profiles")
    .select("full_name, role, is_suspended")
    .eq("id", user.id)
    .single();

  if (
    profileRes.data &&
    profileRes.data.is_suspended === false &&
    isUserRole(profileRes.data.role)
  ) {
    redirect(ROLE_DASHBOARD_PATHS[profileRes.data.role]);
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] p-6">
      <div className="w-full max-w-md space-y-6 rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
          <ShieldOff className="h-7 w-7" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold text-slate-900">
            تم إيقاف هذا الحساب مؤقتاً
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            مرحباً{" "}
            <span className="font-bold text-slate-900">
              {profileRes.data?.full_name ?? user.email}
            </span>
            ، حسابك موقوف حالياً من قبل إدارة المدرسة ولا يمكنك الوصول إلى
            النظام. يرجى التواصل مع الإدارة لإعادة التفعيل.
          </p>
        </div>

        <div className="flex justify-center border-t border-[#E2E8F0] pt-5">
          <LogoutButton />
        </div>
      </div>
    </div>
  );
}
