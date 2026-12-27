"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { LogOut, Menu, ShieldAlert, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { buttonVariants } from "@/components/ui/button";
import { ADMIN_BACKEND_MODE, useAdminSession, type AdminSession } from "@/lib/admin/session";
import { hasPermission, ROLE_LABEL, type AdminPermission } from "@/lib/admin/roles";
import { ADMIN_NAV } from "./admin-nav";

function NavLinks({ session, pathname, onNavigate }: { session: AdminSession; pathname: string | null; onNavigate?: () => void }) {
  const items = ADMIN_NAV.filter((item) => hasPermission(session.roles, item.permission));
  return (
    <nav className="flex flex-1 flex-col gap-1 overflow-y-auto px-3">
      {items.map(({ href, label, icon: Icon, built }) => {
        const active = pathname === href || pathname?.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 font-body text-sm font-medium transition-all duration-200",
              active ? "bg-orange text-white shadow-sm shadow-orange/30" : "text-white/70 hover:bg-white/5 hover:text-white"
            )}
          >
            <Icon size={17} />
            <span className="flex-1">{label}</span>
            {!built && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-white/60">Soon</span>}
          </Link>
        );
      })}
    </nav>
  );
}

function SidebarFooter({ session, onSignOut }: { session: AdminSession; onSignOut: () => void }) {
  return (
    <div className="mt-4 border-t border-white/10 px-6 pt-4">
      <p className="truncate font-body text-sm font-semibold text-white">{session.name}</p>
      <p className="truncate font-body text-xs text-white/50">{session.roles.map((r) => ROLE_LABEL[r]).join(" · ")}</p>
      <button
        type="button"
        onClick={onSignOut}
        className="mt-3 flex items-center gap-2 font-body text-sm text-white/70 transition-colors hover:text-white"
      >
        <LogOut size={15} /> Sign out
      </button>
    </div>
  );
}

function CenteredNotice({ icon, title, body, action }: { icon: ReactNode; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-full bg-navy/5 text-navy">{icon}</span>
      <h1 className="font-heading text-2xl font-semibold text-navy">{title}</h1>
      <p className="max-w-md font-body text-base text-text-grey">{body}</p>
      {action}
    </div>
  );
}

/**
 * Shared layout and access gate for every admin page.
 * - No admin session: sends the visitor to /admin/login.
 * - Signed in but without `permission`: shows a no-access notice instead
 *   of the page (the sidebar already hides links the admin can't use).
 */
export function AdminShell({
  title,
  permission,
  children,
}: {
  title: string;
  permission: AdminPermission;
  children: (session: AdminSession) => ReactNode;
}) {
  const { session, loaded, signOut } = useAdminSession();
  const router = useRouter();
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (loaded && !session) router.replace("/admin/login");
  }, [loaded, session, router]);

  if (!loaded || !session) {
    return <div className="mx-auto mt-24 h-64 w-full max-w-5xl animate-pulse rounded-2xl bg-navy/[0.04]" />;
  }

  const handleSignOut = () => {
    signOut();
    router.replace("/admin/login");
  };

  const allowed = hasPermission(session.roles, permission);

  return (
    <div className="min-h-screen bg-white">
      {/* Mobile top bar */}
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center justify-between bg-navy px-4 lg:hidden">
        <Link href="/admin/dashboard" className="font-heading text-base font-bold text-white">
          TripConsole Admin
        </Link>
        <button type="button" onClick={() => setDrawerOpen(true)} aria-label="Open navigation" className="flex h-9 w-9 items-center justify-center rounded-lg text-white">
          <Menu size={20} />
        </button>
      </header>

      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col bg-navy py-6 lg:flex">
        <Link href="/admin/dashboard" className="px-6 pb-1 font-heading text-base font-bold text-white">
          TripConsole
        </Link>
        <p className="px-6 pb-6 font-body text-[11px] font-semibold uppercase tracking-wide text-white/40">{ADMIN_BACKEND_MODE ? "Admin Panel" : "Admin Panel · Demo"}</p>
        <NavLinks session={session} pathname={pathname} />
        <SidebarFooter session={session} onSignOut={handleSignOut} />
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button type="button" aria-label="Close navigation" onClick={() => setDrawerOpen(false)} className="absolute inset-0 bg-navy/60 backdrop-blur-sm" />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[80vw] flex-col bg-navy py-6 shadow-2xl">
            <div className="flex items-center justify-between px-6 pb-6">
              <span className="font-heading text-base font-bold text-white">TripConsole Admin</span>
              <button type="button" onClick={() => setDrawerOpen(false)} aria-label="Close navigation" className="flex h-9 w-9 items-center justify-center rounded-lg text-white/80 hover:text-white">
                <X size={18} />
              </button>
            </div>
            <NavLinks session={session} pathname={pathname} onNavigate={() => setDrawerOpen(false)} />
            <SidebarFooter session={session} onSignOut={handleSignOut} />
          </aside>
        </div>
      )}

      <div className="min-h-screen px-6 pb-10 pt-20 lg:ml-60 lg:px-10 lg:pt-8 xl:px-14">
        <div className="flex items-center justify-between gap-4 border-b border-navy/10 pb-5">
          <h1 className="font-heading text-xl font-bold text-navy sm:text-2xl">{title}</h1>
          {ADMIN_BACKEND_MODE ? (
            <span className="rounded-full bg-mint px-3 py-1 font-body text-xs font-semibold uppercase tracking-wide text-navy">Backend</span>
          ) : (
            <span className="rounded-full bg-orange/10 px-3 py-1 font-body text-xs font-semibold uppercase tracking-wide text-orange">Demo data</span>
          )}
        </div>
        <main className="mt-6">
          {allowed ? (
            children(session)
          ) : (
            <CenteredNotice
              icon={<ShieldAlert size={24} />}
              title="You don't have access to this page"
              body="Your admin role doesn't include this permission. Ask a Super Admin to assign the role you need."
              action={
                <Link href="/admin/dashboard" className={buttonVariants({ variant: "primary" })}>
                  Back to dashboard
                </Link>
              }
            />
          )}
        </main>
      </div>
    </div>
  );
}
