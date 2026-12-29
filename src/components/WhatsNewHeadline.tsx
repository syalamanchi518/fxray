import Link from "next/link";
import { headlineText } from "@/lib/changes";

/** One small line naming the newest change. The whole line is the link, so it is easy to tap. */
export function WhatsNewHeadline() {
  const text = headlineText();
  if (!text) return null;
  return (
    <p className="mb-2 text-xs text-ink-600">
      <Link href="/whats-new" className="group transition-colors hover:text-ink-900">
        {text}{" "}
        <span className="whitespace-nowrap font-semibold text-accent underline decoration-accent/40 underline-offset-4 transition-colors group-hover:text-ink-950">
          See what&apos;s new →
        </span>
      </Link>
    </p>
  );
}
