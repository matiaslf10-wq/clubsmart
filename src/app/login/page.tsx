import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";

import { LoginForm } from "@/app/login/login-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Ingresar",
  description: "Acceso administrativo a ClubSmart.",
};

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  const supabase = await createClient();

  const { data } =
    await supabase.auth.getClaims();

  if (data?.claims.sub) {
    redirect("/panel");
  }

  return (
    <main className="grid min-h-screen bg-slate-50 lg:grid-cols-2">
      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-9">
          <Link
            href="/"
            className="text-sm font-semibold text-blue-700"
          >
            ← Volver a ClubSmart
          </Link>

          <div className="mt-6">
            <Image
              src="/logorendersmartok.png"
              alt="RenderSmart"
              width={280}
              height={110}
              className="mx-auto h-24 w-auto object-contain sm:h-28"
              priority
            />

            <h1 className="mt-6 text-3xl font-bold tracking-tight text-slate-900">
              Ingresar al panel
            </h1>

            <p className="mt-3 leading-7 text-slate-600">
              Acceso exclusivo para la administración del club.
            </p>
          </div>

          <LoginForm />

          <div className="mt-6 space-y-4 text-center">
  <Link
    href="/auth/recuperar-clave"
    className="block text-sm font-semibold text-blue-700 transition hover:text-blue-800 hover:underline"
  >
    ¿Olvidaste tu contraseña?
  </Link>

  <div className="border-t border-slate-200 pt-5">
    <p className="text-sm text-slate-600">
      ¿Todavía no tenés un club en ClubSmart?
    </p>

    <Link
      href="/registro"
      className="mt-2 inline-block text-sm font-semibold text-blue-700 transition hover:text-blue-800 hover:underline"
    >
      Crear mi club
    </Link>
  </div>
</div>
        </div>
      </section>

      <section className="hidden bg-slate-950 px-12 py-16 text-white lg:flex lg:items-end">
        <div className="max-w-xl">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-blue-300">
            Administración centralizada
          </p>

          <h2 className="mt-5 text-4xl font-bold leading-tight">
            Actividades, horarios, consultas y reservas desde un
            único lugar.
          </h2>

          <p className="mt-5 text-lg leading-8 text-slate-300">
            Los participantes, profesores y familias no necesitan
            crear usuarios. El club conserva el control de la
            información.
          </p>
        </div>
      </section>
    </main>
  );
}
