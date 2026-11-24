import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Lightweight local persistent SQLite adapter using python3 sqlite3 standard library.
 * Persists tables, JSON payloads, and relational keys reliably across process restarts.
 */
export class SqlitePersistentStore {
  private dbPath: string;

  constructor(filename = 'collaborators_persistent.db') {
    const dir = process.env.DATA_STORAGE_DIR || join(process.cwd(), '.data');
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
    this.dbPath = join(dir, filename);
    this.initTables();
  }

  private runSql(sql: string, params: any[] = []): any {
    const script = `
import sqlite3, json, sys

db = sqlite3.connect(sys.argv[1])
db.row_factory = sqlite3.Row
cur = db.cursor()

sql = sys.argv[2]
params = json.loads(sys.argv[3])

try:
    cur.execute(sql, params)
    if sql.strip().upper().startswith("SELECT"):
        rows = [dict(r) for r in cur.fetchall()]
        print(json.dumps(rows))
    else:
        db.commit()
        print(json.dumps({"changes": cur.rowcount, "lastrowid": cur.lastrowid}))
except Exception as e:
    sys.stderr.write(str(e))
    sys.exit(1)
`;
    const out = execFileSync('python3', ['-c', script, this.dbPath, sql, JSON.stringify(params)], {
      encoding: 'utf-8',
    });
    return JSON.parse(out || '{}');
  }

  private initTables(): void {
    const sql = `
      CREATE TABLE IF NOT EXISTS kv_records (
        collection TEXT NOT NULL,
        id TEXT NOT NULL,
        data JSON NOT NULL,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (collection, id)
      );
    `;
    this.runSql(sql, []);
  }

  public get<T>(collection: string, id: string): T | null {
    const res = this.runSql('SELECT data FROM kv_records WHERE collection = ? AND id = ?', [
      collection,
      id,
    ]);
    if (res && res.length > 0) {
      return JSON.parse(res[0].data) as T;
    }
    return null;
  }

  public getAll<T>(collection: string): T[] {
    const res = this.runSql('SELECT data FROM kv_records WHERE collection = ? ORDER BY updated_at ASC', [
      collection,
    ]);
    if (res && Array.isArray(res)) {
      return res.map((r: any) => JSON.parse(r.data) as T);
    }
    return [];
  }

  public set(collection: string, id: string, data: any): void {
    const jsonStr = JSON.stringify(data);
    this.runSql(
      'INSERT INTO kv_records (collection, id, data, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP) ON CONFLICT(collection, id) DO UPDATE SET data = excluded.data, updated_at = CURRENT_TIMESTAMP',
      [collection, id, jsonStr],
    );
  }

  public delete(collection: string, id: string): boolean {
    const res = this.runSql('DELETE FROM kv_records WHERE collection = ? AND id = ?', [
      collection,
      id,
    ]);
    return (res.changes || 0) > 0;
  }

  public count(collection: string): number {
    const res = this.runSql('SELECT COUNT(*) as cnt FROM kv_records WHERE collection = ?', [
      collection,
    ]);
    return res && res.length > 0 ? res[0].cnt : 0;
  }
}

export const defaultPersistentStore = new SqlitePersistentStore();
