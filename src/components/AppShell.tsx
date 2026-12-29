import type { ReactNode } from "react";
import { NotebookPen, UserRound } from "lucide-react";
import { NavLink } from "react-router";
import Auth from "@/hooks/useAuth";
import Avatar from "./Avatar";
import LogoutButton from "./LogoutButton";

const links = [
  { to: "/", label: "Notes", icon: NotebookPen },
  { to: "/account", label: "Account", icon: UserRound },
];

const AppShell = ({ children }: { children: ReactNode }) => {
  const { user } = Auth.useAuth();

  return (
    <div className="min-h-screen md:grid md:grid-cols-[15rem_1fr]">
      <header className="glow flex flex-col gap-5 px-5 py-5 text-rail-foreground md:sticky md:top-0 md:h-screen md:gap-10 md:py-8">
        <p className="text-lg font-medium tracking-tight">
          Private <span className="text-lavender">notes</span>
        </p>

        <nav aria-label="Main">
          <ul className="flex gap-1 md:flex-col">
            {links.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-rail-muted outline-none hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-lavender aria-[current=page]:bg-white/15 aria-[current=page]:text-white"
                >
                  <Icon aria-hidden="true" className="size-4" />
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <section aria-label="Signed-in user" className="flex items-center gap-3 md:mt-auto md:flex-col md:items-stretch">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Avatar name={user?.name} picture={user?.picture} />
            <div className="min-w-0 text-sm">
              <p className="truncate font-medium">{user?.name}</p>
              <p className="truncate text-rail-muted">{user?.email}</p>
            </div>
          </div>
          <LogoutButton />
        </section>
      </header>

      <main className="mx-auto w-full max-w-4xl px-5 py-10 sm:px-10 sm:py-14">{children}</main>
    </div>
  );
};

export default AppShell;
