import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { fetchSessions, revokeSession, type Session } from "@/api/account";
import LoadError from "@/components/LoadError";
import { Button } from "@/components/ui/button";
import { useApiData } from "@/hooks/useApiData";
import Auth from "@/hooks/useAuth";
import { isSessionOver } from "@/lib/session";
import RevokeDialog from "./RevokeDialog";

const EXPIRED = "Your session has expired. Log in again to see your sessions.";

const SessionsPanel = () => {
  const { getAccessTokenSilently } = Auth.useAuth();
  const navigate = useNavigate();
  const { data: sessions, hasFailed, reload } = useApiData(fetchSessions, EXPIRED);
  const [selected, setSelected] = useState<Session | null>(null);
  const [message, setMessage] = useState("");
  const messageRef = useRef<HTMLParagraphElement>(null);

  const handleRevoke = async (session: Session) => {
    try {
      const token = await getAccessTokenSilently();
      await revokeSession(token, session.id);
    } catch (error) {
      if (isSessionOver(error)) navigate("/login", { state: { notice: EXPIRED } });
      return false;
    }
    setSelected(null);
    setMessage(`${session.browser} on ${session.system} no longer has access.`);
    reload();
    // Its row, and the button that had the focus, are about to go
    messageRef.current?.focus();
    return true;
  };

  if (hasFailed) return <LoadError message="We could not load your sessions." onRetry={reload} />;
  if (!sessions) {
    return (
      <p role="status" className="text-muted-foreground">
        Loading your sessions...
      </p>
    );
  }

  return (
    <div>
      <p ref={messageRef} role="status" tabIndex={-1} className="mb-4 font-medium text-success outline-none empty:hidden">
        {message}
      </p>

      <table className="w-full text-left">
        <caption className="mb-4 text-left text-muted-foreground">
          Browsers that can read your notes. Revoke the ones you do not know.
        </caption>
        <thead className="border-y bg-muted text-sm">
          <tr>
            <th scope="col" className="px-3 py-2 font-medium">Browser</th>
            <th scope="col" className="px-3 py-2 font-medium">Last active</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Access</th>
          </tr>
        </thead>
        <tbody className="divide-y border-b">
          {sessions.map((session) => (
            <tr key={session.id}>
              <th scope="row" className="px-3 py-4 font-medium">
                {session.browser}
                <span className="block text-sm font-normal text-muted-foreground">{session.system}</span>
              </th>
              <td className="px-3 py-4 text-sm">
                <time dateTime={session.lastSeenAt}>
                  {new Date(session.lastSeenAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
                </time>
              </td>
              <td className="px-3 py-4 text-right">
                {session.current ? (
                  <span className="rounded-full bg-secondary px-3 py-1 text-sm whitespace-nowrap text-secondary-foreground">
                    This browser
                  </span>
                ) : (
                  <Button
                    variant="outline"
                    aria-label={`Revoke ${session.browser} on ${session.system}`}
                    onClick={() => {
                      setMessage("");
                      setSelected(session);
                    }}
                  >
                    Revoke
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {sessions.length === 1 ? <p className="mt-4 text-muted-foreground">No other browser has access.</p> : null}

      {selected ? (
        <RevokeDialog session={selected} onClose={() => setSelected(null)} onConfirm={() => handleRevoke(selected)} />
      ) : null}
    </div>
  );
};

export default SessionsPanel;
