import { Link } from "react-router";

function NotFound() {
  return (
    <main className="glow grid min-h-screen place-content-center gap-4 px-6 text-center text-rail-foreground">
      <h1 className="text-4xl font-medium tracking-tight">Page not found</h1>
      <Link to="/" className="text-lavender underline underline-offset-4">
        Back to your notes
      </Link>
    </main>
  );
}

export default NotFound;
