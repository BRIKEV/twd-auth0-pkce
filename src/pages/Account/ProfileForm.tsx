import { useState } from "react";
import { useNavigate } from "react-router";
import { saveProfile, type Profile, type ProfileDraft } from "@/api/account";
import Avatar from "@/components/Avatar";
import { Button } from "@/components/ui/button";
import Auth from "@/hooks/useAuth";
import { dropDraft, keepDraft, readDraft } from "@/lib/profileDraft";
import { isSessionOver } from "@/lib/session";
import { validateProfile } from "./validateProfile";

const fields = [
  { name: "displayName", label: "Display name", hint: "Up to 50 characters." },
  { name: "jobTitle", label: "Job title (optional)", hint: "" },
  { name: "website", label: "Website (optional)", hint: "For example, https://example.com" },
] as const;

type Status = "idle" | "saving" | "saved" | "failed" | "restored";

const ProfileForm = ({ profile }: { profile: Profile }) => {
  const { user, getAccessTokenSilently } = Auth.useAuth();
  const navigate = useNavigate();
  const userId = user?.sub ?? "";
  const [restored] = useState(() => readDraft(userId));
  const initial = { ...profile, displayName: profile.displayName ?? user?.name ?? "" };
  const [draft, setDraft] = useState<ProfileDraft>(restored ?? initial);
  const [isChecked, setIsChecked] = useState(false);
  const [status, setStatus] = useState<Status>(restored ? "restored" : "idle");
  const errors = isChecked ? validateProfile(draft) : {};

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    setIsChecked(true);
    const wrong = fields.find(({ name }) => validateProfile(draft)[name]);
    if (wrong) {
      form.querySelector<HTMLInputElement>(`[name=${wrong.name}]`)?.focus();
      return;
    }

    setStatus("saving");
    try {
      const token = await getAccessTokenSilently();
      const saved = await saveProfile(token, draft);
      dropDraft(userId);
      setDraft({ ...saved, displayName: saved.displayName ?? "" });
      setStatus("saved");
    } catch (error) {
      if (isSessionOver(error)) {
        keepDraft(userId, draft);
        navigate("/login", {
          state: {
            notice:
              "Your session expired before we could save your profile. Log in and open Account: your changes are waiting there.",
          },
        });
        return;
      }
      setStatus("failed");
    }
  };

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_14rem]">
      <form noValidate aria-label="Profile" onSubmit={onSubmit} className="space-y-5">
        {status === "restored" ? (
          <div className="rounded-md border-l-4 border-primary bg-secondary p-4 text-secondary-foreground">
            <p role="status">We kept the changes you made before your session expired. Save them to finish.</p>
            <Button
              type="button"
              variant="link"
              className="mt-1 h-auto p-0"
              onClick={() => {
                dropDraft(userId);
                setDraft(initial);
                setStatus("idle");
              }}
            >
              Discard them
            </Button>
          </div>
        ) : null}

        {fields.map(({ name, label, hint }) => (
          <div key={name}>
            <label htmlFor={name} className="block text-sm font-medium">
              {label}
            </label>
            <input
              id={name}
              name={name}
              className="field mt-1.5"
              autoComplete="off"
              value={draft[name]}
              disabled={status === "saving"}
              aria-invalid={errors[name] ? true : undefined}
              aria-describedby={errors[name] || hint ? `${name}-help` : undefined}
              onChange={(event) => {
                setDraft({ ...draft, [name]: event.target.value });
                if (status !== "restored") setStatus("idle");
              }}
            />
            {errors[name] || hint ? (
              <p id={`${name}-help`} className={`mt-1.5 text-sm ${errors[name] ? "text-destructive" : "text-muted-foreground"}`}>
                {errors[name] ?? hint}
              </p>
            ) : null}
          </div>
        ))}

        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" disabled={status === "saving"}>
            {status === "saving" ? "Saving..." : "Save profile"}
          </Button>
          {status === "saved" ? (
            <p role="status" className="text-sm font-medium text-success">
              Profile saved
            </p>
          ) : null}
          {status === "failed" ? (
            <p role="alert" className="text-sm text-destructive">
              We could not save your profile. Try again.
            </p>
          ) : null}
        </div>
      </form>

      <section aria-label="Preview" className="h-fit rounded-lg border bg-muted p-6 text-center">
        <Avatar name={draft.displayName} picture={user?.picture} className="mx-auto size-20 text-2xl" />
        <p className="mt-4 text-lg font-medium break-words">{draft.displayName || "Your name"}</p>
        <p className="mt-1 text-sm break-words text-muted-foreground">{draft.jobTitle || "Your job title"}</p>
        {draft.website ? <p className="mt-3 font-mono text-xs break-all text-primary">{draft.website.replace("https://", "")}</p> : null}
      </section>
    </div>
  );
};

export default ProfileForm;
