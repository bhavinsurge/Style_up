"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { useAuth } from "@/context/auth-context";

const GENDERS = [
  { v: "MALE", l: "Male" },
  { v: "FEMALE", l: "Female" },
  { v: "OTHER", l: "Other" },
  { v: "PREFER_NOT_TO_SAY", l: "Prefer not to say" },
];

export default function AccountPage() {
  const { user, loading, updateProfile } = useAuth();
  const [userName, setUserName] = useState("");
  const [phone, setPhone] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const syncFields = useCallback(() => {
    if (!user) {
      return;
    }
    setUserName(user.userName);
    setPhone(user.phone ?? "");
    setDateOfBirth(user.dateOfBirth ?? "");
    setGender(user.gender ?? "");
  }, [user]);

  useEffect(() => {
    syncFields();
  }, [syncFields]);

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      return;
    }
    setPending(true);
    setError(null);
    setSaved(null);
    try {
      await updateProfile({
        userName: userName.trim() || undefined,
        phone: phone.trim(),
        dateOfBirth: dateOfBirth || undefined,
        gender,
      });
      setSaved("Profile updated");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setPending(false);
    }
  };

  if (loading) {
    return (
      <div className="py-20 text-center text-stone-500">Loading…</div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <p className="text-stone-600">Log in to manage your account.</p>
        <Link
          href="/login"
          className="mt-6 inline-block rounded-full bg-rose-600 px-8 py-2.5 text-sm font-bold text-white"
        >
          Log in
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-14">
      <h1 className="text-2xl font-bold text-stone-900">Account</h1>
      <p className="mt-2 text-sm text-stone-500">
        Email: <span className="font-medium text-stone-800">{user.email}</span>
      </p>

      <form onSubmit={(e) => void onSave(e)} className="mt-10 space-y-4">
        <div>
          <label className="block text-sm font-medium text-stone-700">Name</label>
          <input
            required
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:border-rose-500 focus:ring-2 focus:ring-rose-500/30"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-stone-700">Phone</label>
          <input
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            required
            minLength={8}
            maxLength={20}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:border-rose-500 focus:ring-2 focus:ring-rose-500/30"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-stone-700">Date of birth</label>
          <input
            type="date"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:border-rose-500 focus:ring-2 focus:ring-rose-500/30"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-stone-700">Gender</label>
          <select
            required
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            className="mt-1 w-full rounded-xl border border-stone-300 px-3 py-2.5 text-sm focus:border-rose-500 focus:ring-2 focus:ring-rose-500/30"
          >
            <option value="" disabled>
              Select gender
            </option>
            {GENDERS.map((g) => (
              <option key={g.v} value={g.v}>
                {g.l}
              </option>
            ))}
          </select>
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        {saved && <p className="text-sm text-emerald-600">{saved}</p>}
        <button
          type="submit"
          disabled={pending}
          className="rounded-full bg-stone-900 px-8 py-2.5 text-sm font-bold text-white hover:bg-stone-800 disabled:opacity-60"
        >
          {pending ? "Saving…" : "Save changes"}
        </button>
      </form>
    </div>
  );
}
