import { beforeEach, it, expect, vi } from "vitest";
import { randomUUID } from "node:crypto";
const state = vi.hoisted(() => ({
  rows: new Map<string, string | null>(),
  paid: new Set<string>(),
  tail: Promise.resolve(),
}));
vi.mock("mysql2/promise", () => ({
  default: {
    createPool: () => ({
      async query(sql: string) {
        if (sql.includes("COUNT(*)"))
          return [
            [{ n: Array.from(state.rows.values()).filter(x => !x).length }],
          ];
        return [[]];
      },
      async execute(sql: string, args: string[]) {
        if (sql.startsWith("INSERT IGNORE INTO cover_isbns")) {
          if (!state.rows.has(args[0])) state.rows.set(args[0], null);
        }
        return [[]];
      },
      async getConnection() {
        let release = () => {};
        return {
          async beginTransaction() {},
          async query(sql: string) {
            if (sql.includes("cover_isbn_lock")) {
              const prior = state.tail;
              state.tail = new Promise<void>(r => (release = r));
              await prior;
              return [[]];
            }
            if (sql.includes("request_id IS NULL")) {
              const free = Array.from(state.rows.entries())
                .filter(([, id]) => !id)
                .sort()[0];
              return [free ? [{ isbn: free[0] }] : []];
            }
            throw Error("unexpected SQL: " + sql);
          },
          async execute(sql: string, args: string[]) {
            if (sql.includes("SELECT state"))
              return [state.paid.has(args[0]) ? [{ state: "paid" }] : []];
            if (sql.includes("SELECT isbn")) {
              const old = Array.from(state.rows).find(
                ([, id]) => id === args[0]
              );
              return [old ? [{ isbn: old[0] }] : []];
            }
            if (sql.includes("UPDATE cover_isbns")) {
              state.rows.set(args[1], args[0]);
              return [[]];
            }
            throw Error("unexpected SQL: " + sql);
          },
          async commit() {
            release();
            release = () => {};
          },
          async rollback() {
            release();
            release = () => {};
          },
          release() {
            release();
          },
        };
      },
    }),
  },
}));
import { MysqlIsbnPool, INITIAL_ISBNS } from "./isbn-pool";
beforeEach(() => {
  state.rows.clear();
  state.paid.clear();
  state.tail = Promise.resolve();
});
it("assigns only after payment, serializes simultaneous assignments, and keeps retries stable", async () => {
  const pool = new MysqlIsbnPool("synthetic");
  await pool.init();
  expect(await pool.available()).toBe(10);
  const a = randomUUID(),
    b = randomUUID();
  await expect(pool.assign(a)).rejects.toThrow("payment-required");
  expect(await pool.available()).toBe(10);
  state.paid.add(a);
  state.paid.add(b);
  const [one, two] = await Promise.all([pool.assign(a), pool.assign(b)]);
  expect(one).not.toBe(two);
  expect(INITIAL_ISBNS).toContain(one);
  expect(await pool.assign(a)).toBe(one);
  expect(await pool.available()).toBe(8);
  await pool.init();
  expect(await pool.available()).toBe(8);
});
it("does not reuse an assigned number when the pool is exhausted", async () => {
  const pool = new MysqlIsbnPool("synthetic");
  await pool.init();
  for (const isbn of INITIAL_ISBNS) state.rows.set(isbn, randomUUID());
  const id = randomUUID();
  state.paid.add(id);
  await expect(pool.assign(id)).rejects.toThrow("loppuneet");
  expect(await pool.available()).toBe(0);
});
