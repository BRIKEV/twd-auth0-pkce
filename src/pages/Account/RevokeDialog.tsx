import { useEffect, useRef, useState } from "react";
import type { Session } from "@/api/account";
import { Button } from "@/components/ui/button";

interface RevokeDialogProps {
  session: Session;
  onClose: () => void;
  /** Resolves to false when the session could not be revoked. */
  onConfirm: () => Promise<boolean>;
}

const RevokeDialog = ({ session, onClose, onConfirm }: RevokeDialogProps) => {
  const ref = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<"idle" | "working" | "failed">("idle");

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby="revoke-title"
      onCancel={(event) => {
        event.preventDefault();
        if (status !== "working") onClose();
      }}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-lg border bg-card p-6 text-foreground shadow-xl backdrop:bg-rail/60"
    >
      <h2 id="revoke-title" className="text-xl font-medium">
        Revoke {session.browser} on {session.system}?
      </h2>
      <p className="mt-3 text-muted-foreground">
        It loses access to your notes now. To get it back, someone has to log in there again.
      </p>
      {status === "failed" ? (
        <p role="alert" className="mt-3 text-sm text-destructive">
          We could not revoke it. It still has access.
        </p>
      ) : null}
      <div className="mt-6 flex justify-end gap-3">
        <Button variant="outline" disabled={status === "working"} onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="destructive"
          disabled={status === "working"}
          onClick={async () => {
            setStatus("working");
            if (!(await onConfirm())) setStatus("failed");
          }}
        >
          {status === "working" ? "Revoking..." : "Revoke access"}
        </Button>
      </div>
    </dialog>
  );
};

export default RevokeDialog;
