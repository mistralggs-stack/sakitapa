import Script from "next/script";
import { adEnabled, adPlacements, adsenseClient, type Placement } from "@/lib/monetization/config";

/** Slot iklan AdSense. Tidak merender apa pun sampai dikonfigurasi & diaktifkan (lihat lib/monetization/config.ts). */
export function AdSlot({ placement, label }: { placement: Placement; label: string }) {
  if (!adEnabled(placement)) return null;
  const client = adsenseClient()!;
  return (
    <aside aria-label={label} className="my-6">
      <p className="mb-1 text-xs uppercase tracking-wide text-slate-400">{label}</p>
      <ins className="adsbygoogle block" data-ad-client={client} data-ad-slot={adPlacements[placement].slot} data-ad-format="auto" data-full-width-responsive="true" />
      <Script id={`ads-${placement}`} strategy="afterInteractive">{"(window.adsbygoogle=window.adsbygoogle||[]).push({});"}</Script>
      <Script src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`} strategy="afterInteractive" crossOrigin="anonymous" />
    </aside>
  );
}
