import {
  BellRing,
  BookOpenCheck,
  CalendarCheck,
  GraduationCap,
} from "lucide-react";
import { LoginForm } from "@/components/auth/LoginForm";

const FEATURES = [
  {
    icon: CalendarCheck,
    title: "متابعة الحضور والغياب",
    description: "رصد فوري للحضور والغياب في كل حصة دراسية بدقة عالية.",
  },
  {
    icon: BookOpenCheck,
    title: "إدارة الدرجات والواجبات",
    description: "متابعة الدروس والواجبات المنزلية وتقارير الدرجات أولاً بأول.",
  },
  {
    icon: BellRing,
    title: "تواصل فوري مع ولي الأمر",
    description: "إشعارات وتنبيهات مباشرة لمتابعة مستوى الطالب والمصروفات.",
  },
] as const;

export default function LoginPage() {
  return (
    <main className="grid min-h-screen grid-cols-1 lg:grid-cols-2">
      <section className="flex items-center justify-center bg-white px-6 py-12 sm:px-12 lg:px-16">
        <LoginForm />
      </section>

      <section className="relative hidden overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950 to-blue-900 p-12 text-white lg:flex lg:flex-col lg:justify-between xl:p-16">
        <div className="bg-grid-pattern pointer-events-none absolute inset-0" />
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/15 bg-white/10 backdrop-blur-sm">
            <GraduationCap className="h-6 w-6 text-blue-200" />
          </div>
          <div>
            <p className="text-lg font-bold tracking-tight">
              بوابة المدرسة الذكية
            </p>
            <p className="text-xs font-medium text-blue-200/80">
              EduNexus School Management System
            </p>
          </div>
        </div>

        <div className="relative z-10 my-auto max-w-lg space-y-8 py-12">
          <div className="space-y-4">
            <span className="inline-flex items-center rounded-full border border-blue-400/30 bg-blue-500/15 px-3.5 py-1 text-xs font-semibold text-blue-200">
              منظومة تعليمية متكاملة
            </span>
            <h2 className="text-3xl font-bold leading-snug xl:text-4xl">
              إدارة مدرسية ذكية تجمع الإدارة والمعلم والطالب وولي الأمر في مكان
              واحد
            </h2>
            <p className="text-sm leading-relaxed text-slate-300">
              تجربة رقمية حديثة تسهّل متابعة العملية التعليمية وتضمن الشفافية
              والكفاءة اليومية داخل المدرسة.
            </p>
          </div>

          <div className="space-y-4">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="flex items-start gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-500/20 text-blue-200">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-white">{title}</h3>
                  <p className="text-xs leading-relaxed text-slate-300">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-6 text-xs text-slate-300/80">
          <span>نظام إدارة المدرسة الذكية</span>
          <span>آمن ومتزامن لحظياً</span>
        </div>
      </section>
    </main>
  );
}
