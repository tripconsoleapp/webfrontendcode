import Link from "next/link";

export const metadata = {
  title: "About — Trip.Console",
  description: "What Trip.Console is and who it's built for.",
};

export default function AboutPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="font-serif text-3xl text-navy">About Trip.Console</h1>
      <p className="mt-4 text-text-grey">
        Trip.Console is a planning tool for school, college, corporate, pilgrimage and family groups travelling across
        Kerala. It started from a simple problem: group trips get planned over messy spreadsheets, phone calls to a dozen
        hotels and bus operators, and a lot of guesswork on pricing before anyone actually knows what the trip will cost.
      </p>
      <p className="mt-4 text-text-grey">
        The planner at <Link href="/plan" className="font-medium text-navy underline">/plan</Link> lets an organiser pick
        places or a ready-made route, see an itemised estimate for stay, transport, food and activities, and send a
        request that a Trip.Console organiser confirms with real partners before any advance is paid.
      </p>
      <p className="mt-4 text-text-grey">
        It is a young product, built and maintained by a small team — figures marked &ldquo;Estimate&rdquo; anywhere on the
        site are placeholders until a real partner rate is confirmed.
      </p>
    </main>
  );
}
