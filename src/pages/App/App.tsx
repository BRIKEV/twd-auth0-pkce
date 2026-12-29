import { useNavigate } from "react-router";
import { createNote, fetchNotes } from "@/api/notes";
import AppShell from "@/components/AppShell";
import LoadError from "@/components/LoadError";
import { NoteForm, NoteList } from "@/components/Notes";
import { useApiData } from "@/hooks/useApiData";
import Auth from "@/hooks/useAuth";
import { isSessionOver } from "@/lib/session";

function App() {
  const { getAccessTokenSilently } = Auth.useAuth();
  const navigate = useNavigate();
  const { data: notes, hasFailed, reload } = useApiData(
    fetchNotes,
    "Your session has expired. Log in again to see your notes."
  );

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
          <LoadError message="We could not load your notes." onRetry={reload} />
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
