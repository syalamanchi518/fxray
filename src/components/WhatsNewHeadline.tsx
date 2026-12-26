import Link from "next/link";
import { headlineText } from "@/lib/changes";

/** One small line naming the newest change. The whole line is the link, so it is easy to tap. */
export function WhatsNewHeadline() {
  const text = headlineText();
  if (!text) return null;
  return (
    <p className="mb-2 text-xs text-navy-600">
      <Link href="/whats-new" className="hover:text-navy-900">
        {text}{" "}
        <span className="whitespace-nowrap font-medium text-emerald-700 underline underline-offset-2">
          See what&apos;s new →
        </span>
      </Link>
    </p>
  );
}
