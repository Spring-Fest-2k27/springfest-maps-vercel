import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[var(--sf-charcoal)] px-6 py-16 text-[var(--sf-ivory)]">
      <div className="mx-auto max-w-4xl">
        <p className="mb-4 text-sm uppercase tracking-[0.35em] text-[var(--sf-gold)]">Spring Fest 2027</p>
        <h1 className="max-w-2xl text-5xl leading-tight">Crimson Coruscation</h1>
        <p className="mt-6 max-w-xl text-lg text-[var(--sf-muted-ivory)]">Maps foundation ready for verified IIT Kharagpur GIS data.</p>
        <Link className="mt-10 inline-flex border border-[var(--sf-gold)] px-5 py-3 text-sm uppercase tracking-[0.2em] text-[var(--sf-ivory)]" href="/maps">Open Maps</Link>
      </div>
    </main>
  );
}
