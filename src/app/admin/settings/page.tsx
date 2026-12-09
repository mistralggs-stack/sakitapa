import { Suspense } from "react";
import { connection } from "next/server";
import { DEFAULT_SETTINGS, getSettings, type SettingKey } from "@/engine/settings";
import { saveSettings } from "../actions";
import { Card, Empty, btnPrimary, input, withDb } from "../ui";

const LABELS: Partial<Record<SettingKey, string>> = {
  "ai.enabled": "Izinkan AI (persetujuan founder untuk memakai kredit AI)",
  "limits.dailyTasks": "Batas tugas per hari", "limits.dailyNewTopics": "Topik baru per hari",
  "limits.dailyAiUsd": "Batas biaya AI per hari (USD)", "limits.monthlyAiUsd": "Batas biaya AI per bulan (USD)",
  "ai.model": "Model penulis", "ai.checkerModel": "Model fact checker",
  "hosting.monthlyUsd": "Biaya hosting per bulan (USD, dari tagihan)", "fx.usdToIdr": "Kurs USD→IDR untuk laporan",
  timezone: "Zona waktu (tetap Asia/Jakarta)", "report.hourLocal": "Jam laporan (WIB, info)",
};

export default function SettingsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Pengaturan mesin</h1>
      <Suspense fallback={<Empty>Memuat…</Empty>}><Body /></Suspense>
    </div>
  );
}

async function Body() {
  await connection();
  return withDb(async () => {
    const s = await getSettings();
    const keys = (Object.keys(DEFAULT_SETTINGS) as SettingKey[]).filter((k) => k !== "engine.paused" && k !== "timezone");
    return (
      <Card>
        <form action={saveSettings} className="space-y-3">
          {keys.map((k) => {
            const v = s[k];
            return (
              <label key={k} className="grid items-center gap-2 text-sm sm:grid-cols-[1fr_260px]">
                <span>{LABELS[k] ?? k}<span className="block font-mono text-xs text-slate-400">{k}</span></span>
                {typeof v === "boolean" ? (
                  <select name={k} defaultValue={String(v)} className={input}><option value="false">Tidak</option><option value="true">Ya</option></select>
                ) : (
                  <input name={k} defaultValue={String(v)} type={typeof v === "number" ? "number" : "text"} step="any" min={typeof v === "number" ? 0 : undefined} className={input} />
                )}
              </label>
            );
          })}
          <button className={btnPrimary}>Simpan pengaturan</button>
          <p className="text-xs text-slate-500">Emergency stop ada di halaman Ringkasan dan lewat Telegram /stop. Semua perubahan tercatat di audit log.</p>
        </form>
      </Card>
    );
  });
}
