import { SubmitButton } from "@/components/submit-button";

/** Approve, or reject with a reason. The reason is required for a rejection (checked server-side too). */
export function ReviewForm({ id, action }: { id: string; action: (form: FormData) => Promise<void> }) {
  return (
    <div className="flex flex-col gap-2 sm:items-end">
      <form action={action}>
        <input type="hidden" name="id" value={id} />
        <SubmitButton name="decision" value="VERIFIED" pendingText="Saving…">Verify</SubmitButton>
      </form>
      <details className="w-full sm:w-72">
        <summary className="cursor-pointer text-sm text-red-700">Reject…</summary>
        <form action={action} className="mt-2 space-y-2">
          <input type="hidden" name="id" value={id} />
          <label className="sr-only" htmlFor={`note-${id}`}>Reason</label>
          <textarea id={`note-${id}`} name="note" rows={2} required className="input" placeholder="Reason, shown to them" />
          <SubmitButton className="btn-danger" name="decision" value="REJECTED" pendingText="Saving…">Reject</SubmitButton>
        </form>
      </details>
    </div>
  );
}
