"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAuth } from "@/context/auth-context";

const CATS = [
  { href: "/shop?category=CLOTHING", label: "Clothing" },
  { href: "/shop?category=ACCESSORIES", label: "Accessories" },
  { href: "/shop?category=FOOTWEAR", label: "Footwear" },
  { href: "/shop?category=GROOMING", label: "Grooming" },
  { href: "/shop?category=MAKEUP", label: "Makeup" },
];

export function Header() {
  const { user, logout } = useAuth();
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-stone-200 bg-white/95 shadow-sm backdrop-blur">
      <div className="bg-rose-950 py-2 text-center text-[11px] font-medium tracking-wide text-rose-50">
        Free shipping on first order · AI face picks on Analyze · Grooming & makeup edits added weekly
      </div>
      <div
        className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "1rem",
          maxWidth: "80rem",
          marginLeft: "auto",
          marginRight: "auto",
        }}
      >
        <Link href="/" className="flex flex-col leading-tight">
          <span className="text-xl font-bold tracking-tight text-rose-800">
            Style Hub
          </span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-400">
            wear · groom · glam
          </span>
        </Link>

        <nav className="hidden flex-wrap items-center justify-center gap-2 md:flex lg:gap-3">
          {CATS.map((c) => (
            <Link
              key={c.href}
              href={c.href}
              className="rounded-full px-3 py-1.5 text-xs font-medium text-stone-700 transition hover:bg-rose-50 hover:text-rose-800"
            >
              {c.label}
            </Link>
          ))}
          <Link
            href="/analyze"
            className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wide transition ${
              pathname === "/analyze"
                ? "bg-rose-700 text-white"
                : "bg-stone-900 text-white hover:bg-stone-800"
            }`}
          >
            AI face fit
          </Link>
          <Link
            href="/shop"
            className="rounded-full border border-stone-300 px-4 py-1.5 text-xs font-semibold text-stone-800 hover:border-rose-300 hover:bg-rose-50"
          >
            All products
          </Link>
        </nav>

        <div className="flex items-center gap-3 text-sm">
          {user ? (
            <>
              <Link href="/cart" className="font-semibold text-stone-700 hover:text-rose-700">
                Bag
              </Link>
              <Link href="/account" className="text-stone-600 hover:text-rose-700">
                Account
              </Link>
              <span className="hidden text-stone-400 sm:inline">Hi, {user.userName}</span>
              <button
                type="button"
                onClick={() => logout()}
                className="text-xs text-stone-500 underline underline-offset-2 hover:text-stone-900"
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="text-stone-600 hover:text-rose-700">
                Log in
              </Link>
              <Link
                href="/register"
                className="rounded-full bg-rose-600 px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-rose-500"
              >
                Join
              </Link>
            </>
          )}
        </div>
      </div>

      <nav className="flex border-t border-stone-100 bg-stone-50/80 px-4 py-2 md:hidden">
        <div className="flex gap-2 overflow-x-auto pb-1 text-xs scrollbar-none">
          {CATS.map((c) => (
            <Link
              key={c.href}
              href={c.href}
              className="shrink-0 rounded-full bg-white px-3 py-1 font-medium text-stone-700 ring-1 ring-stone-200"
            >
              {c.label}
            </Link>
          ))}
          <Link
            href="/analyze"
            className="shrink-0 rounded-full bg-stone-900 px-3 py-1 font-bold text-white"
          >
            AI
          </Link>
        </div>
      </nav>
    </header>
  );
}
