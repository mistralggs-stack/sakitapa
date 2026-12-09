import { redirect } from "next/navigation";

/** Halaman lama: draf kini ada di antrean review medis. */
export default function OldDrafts() {
  redirect("/admin/review");
}
