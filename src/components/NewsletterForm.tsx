"use client";

import { useState } from "react";
import { Icon } from "./Icon";

type Copy = { placeholder: string; consent: string; privacy: string; notOpen: string; needConsent: string };

/** Tampilan newsletter saja. Belum terhubung ke layanan apa pun: email tidak dikirim atau disimpan. */
export function NewsletterForm({ copy }: { copy: Copy }) {
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <form
      className="mt-4 space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        setMsg(data.get("consent") ? copy.notOpen : copy.needConsent);
      }}
    >
      <div className="flex overflow-hidden rounded-lg bg-white">
        <label htmlFor="nl-email" className="sr-only">Email</label>
        <input id="nl-email" name="email" type="email" required placeholder={copy.placeholder} className="min-w-0 flex-1 px-3 py-2.5 text-sm text-slate-900 outline-none" />
        <button type="submit" aria-label="OK" className="m-1 grid w-10 place-items-center rounded-md bg-teal-600 text-white hover:bg-teal-700">
          <Icon name="arrowRight" size={18} />
        </button>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="consent" className="h-4 w-4 accent-teal-500" />
        {copy.consent}
      </label>
      <p className="text-xs text-teal-100">{copy.privacy}</p>
      {msg && <p role="status" className="rounded-md bg-teal-900/70 px-3 py-2 text-xs text-white">{msg}</p>}
    </form>
  );
}
