/**
 * Health Tools Developer: jalankan self-test rumus kalkulator (deterministik, tanpa AI).
 * Modul rumus ditulis terpisah di src/lib/tools/formulas.ts (export selfTests).
 */
export async function runToolSelfTests() {
  let mod: { selfTests?: { name: string; run: () => boolean }[] };
  try {
    mod = await import("@/lib/tools/formulas");
  } catch {
    return { status: "absent", passed: 0, failed: 0, total: 0, failures: [] as string[] };
  }
  const tests = mod.selfTests ?? [];
  if (!tests.length) return { status: "absent", passed: 0, failed: 0, total: 0, failures: [] as string[] };
  const failures: string[] = [];
  for (const t of tests) {
    try {
      if (!t.run()) failures.push(t.name);
    } catch (e) {
      failures.push(`${t.name}: ${e instanceof Error ? e.message : e}`);
    }
  }
  return { status: failures.length ? "failing" : "ok", passed: tests.length - failures.length, failed: failures.length, total: tests.length, failures };
}
