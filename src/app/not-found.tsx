import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
      <h1 className="display text-5xl">Page not found</h1>
      <p className="mt-3 text-ink-600">That page does not exist.</p>
      <Link href="/" className="link mt-6 inline-block">
        Go to the home page
      </Link>
    </div>
  );
}
