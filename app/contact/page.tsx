export const metadata = {
  title: "Contact — Trip.Console",
  description: "How to reach Trip.Console.",
};

export default function ContactPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <h1 className="font-serif text-3xl text-navy">Contact</h1>
      <p className="mt-4 text-text-grey">
        For questions about an existing request, a partner enquiry, or anything else —
      </p>
      <a href="mailto:support@tripconsole.in" className="mt-2 block text-lg font-medium text-navy underline">
        support@tripconsole.in
      </a>
      <p className="mt-6 text-sm text-text-grey">
        If you&apos;ve already sent a trip request, mention the request ID from your confirmation so we can find it
        faster.
      </p>
    </main>
  );
}
