import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";

import { Header } from "@/components/Header";
import { AuthProvider } from "@/context/auth-context";
import { CartProvider } from "@/context/cart-context";

import "./globals.css";

const sans = DM_Sans({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Style Hub | Fashion · Beauty · Grooming",
  description:
    "Shop clothing, accessories, footwear, grooming & makeup with AI face-led picks.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`min-h-screen ${sans.className} antialiased bg-stone-50 text-stone-900`}>
        <AuthProvider>
          <CartProvider>
            <Header />
            <main>{children}</main>
          </CartProvider>
          <footer className="mt-20 border-t border-stone-200 bg-white py-12 text-center text-xs text-stone-500">
            <p>© {new Date().getFullYear()} Style Hub — AI-assisted discovery. Prices shown in INR.</p>
          </footer>
        </AuthProvider>
      </body>
    </html>
  );
}
