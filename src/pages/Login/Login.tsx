import { useLocation } from "react-router";
import LoginButton from "@/components/LoginButton";

function LoginPage() {
  // Why the user is back here, when another page sent them
  const notice = (useLocation().state as { notice?: string } | null)?.notice;

  return (
    <div className="flex min-h-screen flex-col md:grid md:grid-cols-2">
      <div className="glow flex flex-col justify-between gap-10 p-8 text-rail-foreground sm:p-12">
        <p className="text-lg font-medium tracking-tight">
          Private <span className="text-lavender">notes</span>
        </p>
        <p className="max-w-md text-4xl leading-[1.1] font-medium tracking-tight sm:text-5xl">
          Log in once. Write what only you can read.
        </p>
        <p className="text-sm text-rail-muted">A TWD example app. Not affiliated with Auth0.</p>
      </div>

      <main className="flex flex-1 items-center p-8 sm:p-12">
        <div className="mx-auto w-full max-w-sm">
          <p className="eyebrow text-primary">Authorization Code + PKCE</p>
          <h1 className="mt-3 text-3xl font-medium tracking-tight">Sign in to continue</h1>
          {notice ? (
            <p role="alert" className="mt-6 rounded-md border-l-4 border-primary bg-secondary p-4 text-secondary-foreground">
              {notice}
            </p>
          ) : null}
          <p className="mt-4 mb-8 text-muted-foreground">
            You will log in on the Auth0 page, then come back to your notes.
          </p>
          <LoginButton />
        </div>
      </main>
    </div>
  );
}

export default LoginPage;
