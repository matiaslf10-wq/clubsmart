import { OffersLink } from "./profes/offers-link";
import { UnreadNoticesLink } from "./avisos/unread-link";
import { canManageReservations } from "@/lib/auth/permissions";
import BrandWordmark from "@/components/BrandWordmark";
import Link from "next/link";
import { redirect } from "next/navigation";

import { logout } from "@/app/panel/actions";
import { PendingReservationsLink } from "@/app/panel/reservas/pending-reservations-link";
import { getAdminContext } from "@/lib/auth/admin-context";
import {
    canManageUsers,
    canViewAudit,
    canViewDelinquency,
    canViewFees,
    canViewNotifications,
    canViewPayments,
} from "@/lib/auth/permissions";
import { hasCapability } from "@/lib/capabilities/has-capability";
import { PLAN_LABELS } from "@/lib/plans/features";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function PanelLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const supabase = await createClient();

  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims?.sub) {
    redirect("/login");
  }

  const context = await getAdminContext();

  const canManagePayments =
    context.commercialAccessEnabled &&
    hasCapability(context.capabilities, "member.payments") &&
    (context.role === "owner" || context.role === "admin");

  const showUsers = canManageUsers(context.role);

  const showAudit =
    context.commercialAccessEnabled &&
    hasCapability(context.capabilities, "organization.audit") &&
    canViewAudit(context.role);

  const showNotifications =
    context.commercialAccessEnabled &&
    hasCapability(context.capabilities, "member.notifications") &&
    canViewNotifications(context.role);

  const showActivities =
    context.commercialAccessEnabled &&
    hasCapability(context.capabilities, "club.activities");

  const showSpaces =
    context.commercialAccessEnabled &&
    hasCapability(context.capabilities, "club.spaces");

  const showReservations =
    context.commercialAccessEnabled &&
    hasCapability(context.capabilities, "member.reservations");

  const showMembers =
    context.commercialAccessEnabled &&
    hasCapability(context.capabilities, "member.directory");

  const showFees =
    context.commercialAccessEnabled &&
    hasCapability(context.capabilities, "member.fees") &&
    canViewFees(context.role, context.financialPermissions);

  const showPayments =
    context.commercialAccessEnabled &&
    hasCapability(context.capabilities, "member.payments") &&
    canViewPayments(context.role, context.financialPermissions);

  const showDelinquency =
    context.commercialAccessEnabled &&
    hasCapability(context.capabilities, "club.delinquency") &&
    canViewDelinquency(context.role, context.financialPermissions);

  const showClubProfile =
    context.commercialAccessEnabled &&
    hasCapability(context.capabilities, "club.profile");

  const showPublicPage =
    context.commercialAccessEnabled &&
    hasCapability(context.capabilities, "club.public_page");

  const showExports =
    context.commercialAccessEnabled &&
    hasCapability(context.capabilities, "organization.exports");

  return (
    <main className="min-h-screen bg-slate-100 text-slate-900">
      <header className="club-header">
        <div className="mx-auto max-w-7xl px-6 py-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <Link href="/panel" className="group">
              <div className="flex items-center gap-3">
                <p className="font-bold text-white">
                  <BrandWordmark />
                </p>

                <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                  {PLAN_LABELS[context.planCode]}
                </span>
              </div>

              <p className="mt-1 text-xs text-slate-300">{context.clubName}</p>
            </Link>

            <nav className="flex flex-wrap items-center gap-1">
              <Link
                href="/panel"
                className="text-sm font-medium text-slate-600 transition hover:text-blue-700"
              >
                Resumen
              </Link>

              {showActivities ? (
                <Link
                  href="/panel/actividades"
                  className="text-sm font-medium text-slate-600 transition hover:text-blue-700"
                >
                  Actividades
                </Link>
              ) : null}

              {showSpaces ? (
                <Link
                  href="/panel/espacios"
                  className="text-sm font-medium text-slate-600 transition hover:text-blue-700"
                >
                  Espacios
                </Link>
              ) : null}

              {process.env.CLUBSMART_INTERNAL_PANEL_ENABLED==="true" && ["owner","admin"].includes(context.role) && <UnreadNoticesLink clubId={context.clubId} />}
              {context.commercialAccessEnabled && ["owner","admin"].includes(context.role) && <OffersLink key={context.clubId} clubId={context.clubId} />}
              {showReservations && canManageReservations(context.role) && <Link href="/panel/ofertas" className="text-sm font-medium text-slate-600">Ofertas</Link>}
              {showReservations ? <PendingReservationsLink /> : null}

              {showMembers ? (
                <Link
                  href="/panel/personas"
                  className="text-sm font-medium text-slate-600 transition hover:text-blue-700"
                >
                  Personas
                </Link>
              ) : null}

              {showUsers ? (
                <Link
                  href="/panel/usuarios"
                  className="text-sm font-medium text-slate-600 transition hover:text-blue-700"
                >
                  Usuarios
                </Link>
              ) : null}

              {showAudit ? (
                <Link
                  href="/panel/auditoria"
                  className="text-sm font-medium text-slate-600 transition hover:text-blue-700"
                >
                  Auditoría
                </Link>
              ) : null}

              {showNotifications && <Link href="/panel/comunidad" className="text-sm font-medium text-slate-600 hover:text-blue-700">Comunidad</Link>}
              {showNotifications ? (
                <Link
                  href="/panel/notificaciones"
                  className="text-sm font-medium text-slate-600 transition hover:text-blue-700"
                >
                  Notificaciones
                </Link>
              ) : null}

              {showFees ? (
                <Link
                  href="/panel/cuotas"
                  className="text-sm font-medium text-slate-600 transition hover:text-blue-700"
                >
                  Cuotas
                </Link>
              ) : null}

              {showDelinquency ? (
                <Link
                  href="/panel/morosidad"
                  className="text-sm font-medium text-slate-600 transition hover:text-blue-700"
                >
                  Morosidad
                </Link>
              ) : null}

              {showPayments ? (
                <Link
                  href="/panel/pagos"
                  className="text-sm font-medium text-slate-600 transition hover:text-blue-700"
                >
                  Pagos
                </Link>
              ) : null}

              {showClubProfile ? (
                <Link
                  href="/panel/club"
                  className="text-sm font-medium text-slate-600 transition hover:text-blue-700"
                >
                  Establecimiento
                </Link>
              ) : null}

              {showExports ? (
                <Link
                  href="/panel/exportaciones"
                  className="text-sm font-medium text-slate-600 transition hover:text-blue-700"
                >
                  Exportaciones
                </Link>
              ) : null}

              <Link
                href="/panel/plan"
                className="text-sm font-medium text-slate-600 transition hover:text-blue-700"
              >
                Mi plan
              </Link>

              {showPublicPage ? (
                <Link
                  href={`/clubes/${context.clubSlug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-slate-600 transition hover:text-blue-700"
                >
                  Ver página pública
                </Link>
              ) : null}

              <form action={logout}>
                <button
                  type="submit"
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold transition hover:bg-blue-700"
                >
                  Cerrar sesión
                </button>
              </form>
            </nav>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-8">{children}</div>
    </main>
  );
}
