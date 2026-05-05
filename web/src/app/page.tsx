import Link from "next/link";

import { ProductCard } from "@/components/product-card";
import { fetchProductsList } from "@/lib/products-server";

export default async function HomePage() {
  const all = await fetchProductsList();
  const featured = all.slice(0, 8);

  return (
    <div>
      <section className="relative overflow-hidden bg-linear-to-br from-rose-100 via-white to-stone-100">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:grid-cols-2 md:py-24">
          <div className="flex flex-col justify-center">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-rose-700">
              New season · same you
            </p>
            <h1 className="mt-4 text-4xl font-bold leading-tight text-stone-900 md:text-5xl">
              Shop like your favourite mall — with AI face-led edits.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-stone-600">
              Clothing, footwear, grooming, makeup & accessories curated for discovery. Our Analyze flow reads your selfie on-device for smarter starting points.
            </p>
            <div className="mt-10 flex flex-wrap gap-4">
              <Link
                href="/shop"
                className="rounded-full bg-rose-600 px-8 py-3 text-sm font-bold text-white shadow-lg shadow-rose-200 hover:bg-rose-500"
              >
                Shop all
              </Link>
              <Link
                href="/analyze"
                className="rounded-full border border-stone-900 px-8 py-3 text-sm font-bold text-stone-900 hover:bg-stone-900 hover:text-white"
              >
                Try AI analyze
              </Link>
            </div>
          </div>
          <div className="relative hidden min-h-[320px] rounded-3xl bg-linear-to-br from-stone-200 to-stone-100 md:block">
            <div className="absolute inset-8 rounded-2xl bg-white shadow-xl ring-1 ring-stone-200/80" />
            <p className="absolute bottom-10 left-10 right-10 text-sm font-semibold text-stone-700">
              “Face-led styling cues help us line up edits — menswear lane, adult band, fuller frame — without shipping your biometric data off-device.”
            </p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-stone-900">
              Recommended for you
            </h2>
            <p className="mt-2 text-sm text-stone-500">
              Curated arrivals — pair with Analyze for sharper gender & age band guesses.
            </p>
          </div>
          <Link
            href="/shop"
            className="text-sm font-bold text-rose-700 underline decoration-rose-300 underline-offset-4 hover:text-rose-800"
          >
            View everything →
          </Link>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>

        {featured.length === 0 && (
          <p className="mt-12 text-center text-stone-500">
            Start the API and run seed — then refresh for product tiles here.
          </p>
        )}
      </section>
    </div>
  );
}
