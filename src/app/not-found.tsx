import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-24 text-center sm:px-6">
      <h1 className="text-3xl font-semibold text-navy-950">Page not found</h1>
      <p className="mt-3 text-navy-600">That page does not exist.</p>
      <Link href="/" className="mt-6 inline-block font-medium text-emerald-700 underline underline-offset-2 transition-colors hover:text-emerald-800">
        Go to the home page
      </Link>
    </div>
  );
}
