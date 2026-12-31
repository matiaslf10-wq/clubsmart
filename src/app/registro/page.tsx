import Link from "next/link";
import { registerClubOwner } from "./actions";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ sent?: string; error?: string }>;
};

const inputClass = "mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export default async function RegisterPage({ searchParams }: PageProps) {
  const params = await searchParams;

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10 sm:px-6">
      <div className="w-full max-w-md">
        <Link href="/" className="text-sm font-semibold text-blue-700">
          ← Volver a ClubSmart
        </Link>

        <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          {params.sent === "1" ? (
            <>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">Revisá tu correo</h1>
              <p className="mt-4 leading-7 text-slate-600">
                Te enviamos un enlace para confirmar tu cuenta. Después podrás crear tu club y empezar a usar ClubSmart gratis.
              </p>
              <p className="mt-4 text-sm text-slate-500">Si no encontrás el mensaje, revisá el correo no deseado.</p>
              <Link href="/login" className="mt-6 inline-flex font-semibold text-blue-700 hover:text-blue-800">
                Ir al inicio de sesión
              </Link>
            </>
          ) : (
            <>
              <h1 className="text-3xl font-bold tracking-tight text-slate-900">
                Creá tu cuenta gratis
              </h1>
              <p className="mt-3 leading-7 text-slate-600">
                Empezá a administrar tu club con ClubSmart, sin suscripciones ni pagos de alta.
              </p>

              {params.error ? (
                <div role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                  {params.error}
                </div>
              ) : null}

              <form action={registerClubOwner} className="mt-7 space-y-5">
                <div>
                  <label htmlFor="email" className="text-sm font-semibold text-slate-800">Correo electrónico</label>
                  <input id="email" name="email" type="email" required autoComplete="email" className={inputClass} />
                </div>
                <div>
                  <label htmlFor="password" className="text-sm font-semibold text-slate-800">Contraseña</label>
                  <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" aria-describedby="password-hint" className={inputClass} />
                  <p id="password-hint" className="mt-2 text-xs text-slate-500">Al menos 8 caracteres.</p>
                </div>
                <div>
                  <label htmlFor="password_confirmation" className="text-sm font-semibold text-slate-800">Repetir contraseña</label>
                  <input id="password_confirmation" name="password_confirmation" type="password" required minLength={8} autoComplete="new-password" className={inputClass} />
                </div>
                <button type="submit" className="w-full rounded-xl bg-blue-700 px-5 py-3.5 font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700">
                  Crear mi cuenta gratis
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-slate-600">
                ¿Ya tenés una cuenta?{" "}
                <Link href="/login" className="font-semibold text-blue-700 hover:text-blue-800">Iniciar sesión</Link>
              </p>
            </>
          )}
        </section>
      </div>
    </main>
  );
}
