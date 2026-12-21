import mysql, { type RowDataPacket } from "mysql2/promise";
import { normalizeIsbn } from "../../shared/isbn";
export const INITIAL_ISBNS = [
  "9789527692905",
  "9789527692912",
  "9789527692929",
  "9789527692936",
  "9789527692943",
  "9789527692950",
  "9789527692967",
  "9789527692974",
  "9789527692981",
  "9789527692998",
];
export interface IsbnPool {
  assign(paidRequestId: string): Promise<string>;
  available(): Promise<number>;
}
/** Assignments outlive the 30-day manuscript retention. Never recycle a used ISBN. */
export class MysqlIsbnPool implements IsbnPool {
  private pool;
  constructor(url: string) {
    this.pool = mysql.createPool({ uri: url, connectionLimit: 2 });
  }
  async init() {
    await this.pool.query(
      "CREATE TABLE IF NOT EXISTS cover_isbns (isbn CHAR(13) PRIMARY KEY, request_id CHAR(36) UNIQUE NULL, assigned_at TIMESTAMP NULL)"
    );
    await this.pool.query(
      "CREATE TABLE IF NOT EXISTS cover_isbn_lock (id INT PRIMARY KEY)"
    );
    await this.pool.query("INSERT IGNORE INTO cover_isbn_lock (id) VALUES (1)");
    for (const isbn of INITIAL_ISBNS)
      await this.pool.execute(
        "INSERT IGNORE INTO cover_isbns (isbn) VALUES (?)",
        [normalizeIsbn(isbn)]
      );
  }
  async available() {
    const [r] = await this.pool.query<RowDataPacket[]>(
      "SELECT COUNT(*) AS n FROM cover_isbns WHERE request_id IS NULL"
    );
    return Number(r[0].n);
  }
  async assign(id: string) {
    if (!/^[a-f0-9-]{36}$/.test(id)) throw Error("invalid-order");
    const db = await this.pool.getConnection();
    try {
      await db.beginTransaction();
      await db.query("SELECT id FROM cover_isbn_lock WHERE id=1 FOR UPDATE");
      const [paid] = await db.execute<RowDataPacket[]>(
        "SELECT state FROM cover_checkouts WHERE id=?",
        [id]
      );
      if (paid[0]?.state !== "paid") throw Error("payment-required");
      const [old] = await db.execute<RowDataPacket[]>(
        "SELECT isbn FROM cover_isbns WHERE request_id=?",
        [id]
      );
      if (old[0]) {
        await db.commit();
        return String(old[0].isbn);
      }
      const [free] = await db.query<RowDataPacket[]>(
        "SELECT isbn FROM cover_isbns WHERE request_id IS NULL ORDER BY isbn LIMIT 1 FOR UPDATE"
      );
      if (!free[0])
        throw Error(
          "ISBN-tunnukset ovat loppuneet. Tuotantopaketti odottaa uutta tunnusta."
        );
      const isbn = String(free[0].isbn);
      await db.execute(
        "UPDATE cover_isbns SET request_id=?,assigned_at=CURRENT_TIMESTAMP WHERE isbn=? AND request_id IS NULL",
        [id, isbn]
      );
      await db.commit();
      return isbn;
    } catch (e) {
      await db.rollback();
      throw e;
    } finally {
      db.release();
    }
  }
}
