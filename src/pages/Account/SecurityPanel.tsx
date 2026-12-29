import Auth from "@/hooks/useAuth";

// Auth0 puts the connection at the start of the sub claim: "google-oauth2|123"
const METHODS: Record<string, string> = {
  auth0: "Email and password",
  "google-oauth2": "Google",
  github: "GitHub",
};

const SecurityPanel = () => {
  const { user } = Auth.useAuth();
  const connection = user?.sub?.split("|")[0] ?? "";

  const facts = [
    { term: "You log in with", value: METHODS[connection] ?? connection },
    { term: "Email", value: user?.email },
    { term: "Email verified", value: user?.email_verified ? "Yes" : "No. Look for the message from Auth0 in your inbox." },
  ];

  return (
    <div>
      <dl className="divide-y border-y">
        {facts.map(({ term, value }) => (
          <div key={term} className="grid gap-1 py-4 sm:grid-cols-[12rem_1fr]">
            <dt className="text-muted-foreground">{term}</dt>
            <dd className="font-medium break-words">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6 max-w-xl text-muted-foreground">
        You log in on the Auth0 page. This app never sees your password.
      </p>
    </div>
  );
};

export default SecurityPanel;
