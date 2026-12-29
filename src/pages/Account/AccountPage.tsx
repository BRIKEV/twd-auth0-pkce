import { useSearchParams } from "react-router";
import { fetchProfile } from "@/api/account";
import AppShell from "@/components/AppShell";
import LoadError from "@/components/LoadError";
import { useApiData } from "@/hooks/useApiData";
import ProfileForm from "./ProfileForm";
import SecurityPanel from "./SecurityPanel";
import SessionsPanel from "./SessionsPanel";

const tabs = [
  { id: "profile", label: "Profile" },
  { id: "security", label: "Security" },
  { id: "sessions", label: "Sessions" },
];

const AccountPage = () => {
  const [params, setParams] = useSearchParams();
  const active = tabs.find(({ id }) => id === params.get("tab"))?.id ?? "profile";
  const { data: profile, hasFailed, reload } = useApiData(
    fetchProfile,
    "Your session has expired. Log in again to see your account."
  );

  const select = (id: string) => setParams({ tab: id }, { replace: true });

  // Arrow keys move between tabs, as the ARIA tabs pattern asks
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const index = tabs.findIndex(({ id }) => id === active);
    const next = tabs[(index + step + tabs.length) % tabs.length].id;
    select(next);
    document.getElementById(`tab-${next}`)?.focus();
  };

  const panels: Record<string, React.ReactNode> = {
    profile: hasFailed ? (
      <LoadError message="We could not load your profile." onRetry={reload} />
    ) : profile ? (
      <ProfileForm profile={profile} />
    ) : (
      <p role="status" className="text-muted-foreground">
        Loading your profile...
      </p>
    ),
    security: <SecurityPanel />,
    sessions: <SessionsPanel />,
  };

  return (
    <AppShell>
      <h1 className="text-4xl font-medium tracking-tight sm:text-5xl">Your account</h1>

      <div role="tablist" aria-label="Account" onKeyDown={onKeyDown} className="mt-8 flex gap-1 border-b">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`tab-${id}`}
            aria-controls={`panel-${id}`}
            aria-selected={id === active}
            tabIndex={id === active ? 0 : -1}
            onClick={() => select(id)}
            className="-mb-px border-b-2 border-transparent px-4 py-3 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring aria-selected:border-primary aria-selected:font-medium aria-selected:text-foreground"
          >
            {label}
          </button>
        ))}
      </div>

      {/* Panels stay mounted, so a half-written profile survives a look at another tab */}
      {tabs.map(({ id }) => (
        <div key={id} role="tabpanel" id={`panel-${id}`} aria-labelledby={`tab-${id}`} hidden={id !== active} className="pt-8">
          {panels[id]}
        </div>
      ))}
    </AppShell>
  );
};

export default AccountPage;
