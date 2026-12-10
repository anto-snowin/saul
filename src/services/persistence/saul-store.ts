import fs from "fs/promises";
import path from "path";
import type { SaulDatabaseState } from "@/types/saul";
import { createInitialSeedState } from "@/lib/demo-seed";
import { assertLoanInvariant, assertVaultInvariant } from "@/lib/accounting/vault-math";

const STATE_DIR = path.join(process.cwd(), "tmp");
const STATE_FILE = path.join(STATE_DIR, "saul-runtime-state.json");

const globalForStore = globalThis as unknown as {
  __saulStoreMutex?: Promise<unknown>;
};

async function withMutex<T>(fn: () => Promise<T>): Promise<T> {
  const prev = globalForStore.__saulStoreMutex ?? Promise.resolve();
  let resolveNext!: () => void;
  const next = new Promise<void>((res) => {
    resolveNext = res;
  });
  globalForStore.__saulStoreMutex = prev.then(() => next);
  await prev;
  try {
    return await fn();
  } finally {
    resolveNext();
  }
}

async function ensureStateFile(): Promise<SaulDatabaseState> {
  try {
    const raw = await fs.readFile(STATE_FILE, "utf8");
    return JSON.parse(raw) as SaulDatabaseState;
  } catch {
    const seed = createInitialSeedState();
    await fs.mkdir(STATE_DIR, { recursive: true });
    await fs.writeFile(STATE_FILE, JSON.stringify(seed, null, 2), "utf8");
    return seed;
  }
}

export async function readStore(): Promise<SaulDatabaseState> {
  return ensureStateFile();
}

export async function mutateStore<T>(
  mutator: (draft: SaulDatabaseState) => T | Promise<T>,
): Promise<T> {
  return withMutex(async () => {
    const draft = await ensureStateFile();
    const result = await mutator(draft);

    // Enforce vault and loan conservation invariants on every state commit
    for (const proj of draft.projects) {
      assertVaultInvariant(proj.vault);
      assertLoanInvariant(proj.loan);
    }

    await fs.mkdir(STATE_DIR, { recursive: true });
    await fs.writeFile(STATE_FILE, JSON.stringify(draft, null, 2), "utf8");
    return result;
  });
}

export async function resetStoreToSeed(): Promise<SaulDatabaseState> {
  return withMutex(async () => {
    const seed = createInitialSeedState();
    await fs.mkdir(STATE_DIR, { recursive: true });
    await fs.writeFile(STATE_FILE, JSON.stringify(seed, null, 2), "utf8");
    return seed;
  });
}
