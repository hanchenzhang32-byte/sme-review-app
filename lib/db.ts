import path from "node:path";
import { PGlite } from "@electric-sql/pglite";

// Keep one database for the whole server process. In development Next.js reloads modules,
// so the instance is stored on globalThis to avoid opening the same folder twice.
const store = globalThis as unknown as { pglite?: Promise<PGlite> };

export function getDb(): Promise<PGlite> {
  if (!store.pglite) {
    const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".pglite");
    store.pglite = PGlite.create(dir);
  }
  return store.pglite;
}
