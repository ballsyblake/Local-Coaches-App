import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-ink-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const TONES = {
  neutral: "bg-ink-100 text-ink-700 ring-ink-200",
  brand: "bg-brand-50 text-brand-800 ring-brand-200",
  green: "bg-green-50 text-green-800 ring-green-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  red: "bg-red-50 text-red-800 ring-red-200",
} as const;

export function Badge({ tone = "neutral", children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${TONES[tone]}`}>
      {children}
    </span>
  );
}

/** The badge that carries the product: every profile shows one. */
export function VerifyBadge({ status }: { status: "VERIFIED" | "PENDING" | "REJECTED" | "UNVERIFIED" }) {
  switch (status) {
    case "VERIFIED":
      return <Badge tone="green">Verified</Badge>;
    case "PENDING":
      return <Badge tone="amber">Awaiting verification</Badge>;
    case "REJECTED":
      return <Badge tone="red">Not verified</Badge>;
    default:
      return <Badge tone="amber">Unverified</Badge>;
  }
}

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-ink-300 bg-white p-8 text-center">
      <p className="font-medium text-ink-800">{title}</p>
      {children && <div className="mt-2 text-sm text-ink-600">{children}</div>}
    </div>
  );
}

export function Notice({ tone = "brand", children }: { tone?: "brand" | "amber" | "red" | "green"; children: ReactNode }) {
  const cls = {
    brand: "border-brand-200 bg-brand-50 text-brand-900",
    amber: "border-amber-200 bg-amber-50 text-amber-900",
    red: "border-red-200 bg-red-50 text-red-900",
    green: "border-green-200 bg-green-50 text-green-900",
  }[tone];
  return <div className={`rounded-md border px-4 py-3 text-sm ${cls}`}>{children}</div>;
}

export function FieldError({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-sm text-red-700">{message}</p> : null;
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="mb-4 inline-block text-sm text-ink-600 hover:text-ink-900">
      ← {children}
    </Link>
  );
}

export function Stat({ label, value, href }: { label: string; value: ReactNode; href?: string }) {
  const body = (
    <>
      <p className="text-sm text-ink-600">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </>
  );
  return href ? (
    <Link href={href} className="card block hover:border-brand-300">
      {body}
    </Link>
  ) : (
    <div className="card">{body}</div>
  );
}
