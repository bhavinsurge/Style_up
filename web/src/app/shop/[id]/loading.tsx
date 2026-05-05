export default function ProductDetailLoading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse px-4 py-10">
      <div className="h-4 w-64 rounded bg-stone-200" />
      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <div
          className="rounded-2xl bg-stone-200"
          style={{ aspectRatio: "3 / 4" }}
        />
        <div className="space-y-4">
          <div className="h-10 w-3/4 rounded bg-stone-200" />
          <div className="h-6 w-1/2 rounded bg-stone-200" />
          <div className="h-8 w-32 rounded bg-stone-200" />
        </div>
      </div>
    </div>
  );
}
