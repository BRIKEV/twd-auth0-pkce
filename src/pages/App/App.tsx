import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { createNote, fetchNotes, type Note } from "@/api/notes";
import AppShell from "@/components/AppShell";
import { NoteForm, NoteList } from "@/components/Notes";
import { Button } from "@/components/ui/button";
import Auth from "@/hooks/useAuth";
import { isSessionOver } from "@/lib/session";

function App() {
  const { getAccessTokenSilently } = Auth.useAuth();
  const navigate = useNavigate();
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  const [version, setVersion] = useState(0);
  const reload = () => setVersion((current) => current + 1);

  useEffect(() => {
    let isStale = false;

    const loadNotes = async () => {
      try {
        const token = await getAccessTokenSilently();
        const data = await fetchNotes(token);
        if (isStale) return;
        setNotes(data);
        setHasFailed(false);
      } catch (error) {
        if (isStale) return;
        if (isSessionOver(error)) {
          navigate("/login", { state: { notice: "Your session has expired. Log in again to see your notes." } });
        } else {
          setHasFailed(true);
        }
      }
    };
    void loadNotes();

    return () => {
      isStale = true;
    };
  }, [getAccessTokenSilently, navigate, version]);

  const handleCreateNote = async (title: string, content: string) => {
    try {
      const token = await getAccessTokenSilently();
      await createNote(token, { title, content });
    } catch (error) {
      if (isSessionOver(error)) {
        navigate("/login", { state: { notice: `Your session has expired, so "${title}" was not saved. Log in and add it again.` } });
      }
      return false;
    }
    reload();
    return true;
  };

  return (
    <AppShell>
      <p className="eyebrow text-primary">Signed in with Auth0</p>
      <h1 className="mt-3 text-4xl font-medium tracking-tight sm:text-5xl">Your notes</h1>
      <p className="mt-3 max-w-xl text-muted-foreground">
        Every request carries your access token, so the API only returns what is yours.
      </p>

      <div className="mt-10">
        <NoteForm onCreateNote={handleCreateNote} />
      </div>

      <section aria-labelledby="saved-notes" className="mt-10">
        <h2 id="saved-notes" className="mb-4 text-xl font-medium">
          Saved notes
        </h2>
        {hasFailed ? (
          <div role="alert" className="flex flex-wrap items-center gap-4 rounded-lg border border-destructive p-4">
            <p>We could not load your notes.</p>
            <Button variant="outline" onClick={reload}>
              Try again
            </Button>
          </div>
        ) : notes ? (
          <NoteList notes={notes} />
        ) : (
          <p role="status" className="text-muted-foreground">
            Loading your notes...
          </p>
        )}
      </section>
    </AppShell>
  );
}

export default App;
