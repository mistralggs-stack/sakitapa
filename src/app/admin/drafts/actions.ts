"use server";

import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { isAdminAuthorized } from "@/lib/auth";
import { setDraftStatus } from "@/lib/drafts/store";
import type { DraftStatus } from "@/lib/drafts/types";

const STATUSES: DraftStatus[] = ["pending", "approved", "rejected"];

/** Ubah status tinjauan. Ini TIDAK menerbitkan artikel ke situs. */
export async function reviewDraft(formData: FormData) {
  // Cek ulang di sini; jangan hanya mengandalkan proxy.
  if (!isAdminAuthorized((await headers()).get("authorization"))) throw new Error("unauthorized");
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "") as DraftStatus;
  const note = String(formData.get("note") ?? "").slice(0, 2000);
  if (!STATUSES.includes(status)) throw new Error("status tidak valid");
  if (status === "rejected" && !note.trim()) throw new Error("Alasan penolakan wajib diisi");
  await setDraftStatus(id, status, note);
  revalidatePath("/admin/drafts");
  revalidatePath(`/admin/drafts/${id}`);
}
