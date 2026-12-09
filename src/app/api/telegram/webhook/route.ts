import { safeEqual } from "@/lib/auth";
import { audit, getSettings, setSetting } from "@/engine/settings";
import { queueCounts } from "@/engine/queue";
import { aiSpend } from "@/engine/costs";
import { collectReportData, formatReport, sendTelegram } from "@/engine/agents/report";

/**
 * Perintah Telegram founder: /status, /report, /stop (emergency stop), /resume.
 * Hanya menerima request dengan secret token webhook dan dari TELEGRAM_CHAT_ID.
 */
export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || !safeEqual(req.headers.get("x-telegram-bot-api-secret-token") ?? "", secret)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const update = (await req.json().catch(() => null)) as { message?: { chat?: { id?: number | string }; text?: string } } | null;
  const chatId = String(update?.message?.chat?.id ?? "");
  if (!chatId || chatId !== process.env.TELEGRAM_CHAT_ID) return Response.json({ ok: true, ignored: true });
  const cmd = (update?.message?.text ?? "").trim().split(/\s+/)[0].split("@")[0].toLowerCase();
  const actor = `telegram:${chatId}`;
  let reply: string;
  switch (cmd) {
    case "/stop":
      await setSetting("engine.paused", true, actor);
      reply = "⛔ Emergency stop AKTIF. Semua agen berhenti (kecuali laporan). Kirim /resume untuk melanjutkan.";
      break;
    case "/resume":
      await setSetting("engine.paused", false, actor);
      reply = "✅ Mesin berjalan lagi. Tugas akan diambil pada tick berikutnya.";
      break;
    case "/status": {
      const s = await getSettings();
      const q = await queueCounts();
      const spend = await aiSpend();
      reply = [
        `<b>Status mesin</b>: ${s["engine.paused"] ? "DIHENTIKAN" : "berjalan"}`,
        `AI: ${s["ai.enabled"] ? "diizinkan" : "belum diizinkan"} · biaya hari ini $${spend.day.toFixed(4)} / $${s["limits.dailyAiUsd"]}, bulan ini $${spend.month.toFixed(4)} / $${s["limits.monthlyAiUsd"]}`,
        `Antrean: ${Object.entries(q).map(([k, v]) => `${k} ${v}`).join(", ") || "kosong"}`,
      ].join("\n");
      break;
    }
    case "/report":
      reply = formatReport(await collectReportData());
      break;
    default:
      reply = "Perintah: /status, /report, /stop, /resume";
  }
  await audit(actor, "telegram.command", null, null, { cmd });
  await sendTelegram(reply).catch((e) => console.error("[telegram] gagal kirim", e));
  return Response.json({ ok: true });
}
