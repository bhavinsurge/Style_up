import Link from "next/link";

export default function ProductNotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <h1 className="text-2xl font-bold text-stone-900">Product not found</h1>
      <p className="mt-3 text-sm text-stone-600">
        This item may have been removed or the link is incorrect.
      </p>
      <Link
        href="/shop"
        className="mt-8 inline-block rounded-full bg-rose-600 px-8 py-3 text-sm font-bold text-white hover:bg-rose-500"
      >
        Back to shop
      </Link>
    </div>
  );
}
