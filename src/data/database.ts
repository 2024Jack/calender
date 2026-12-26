// 最小的 SQLite 接口，应用使用 expo-sqlite，测试使用 Node 内置的 SQLite。
export interface Database {
  execAsync(sql: string): Promise<void>;
  getAllAsync<T>(sql: string, ...args: string[]): Promise<T[]>;
  runAsync(sql: string, ...args: string[]): Promise<unknown>;
}

export async function initializeDatabase(db: Database) {
  const [info] = await db.getAllAsync<{ user_version: number }>('PRAGMA user_version');
  if (info.user_version > 2) throw new Error('请用较新版本的日序打开此数据库');
  if (info.user_version === 2) return;
  try {
    await db.execAsync(`
      BEGIN IMMEDIATE;
      CREATE TABLE IF NOT EXISTS entries (
        scope TEXT NOT NULL CHECK (scope IN ('day','week','month','year')),
        start_date TEXT NOT NULL,
        mode TEXT NOT NULL CHECK (mode IN ('plan','review')),
        tasks_json TEXT NOT NULL,
        text TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (scope, start_date, mode)
      ) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS favorite_days (
        date TEXT PRIMARY KEY NOT NULL,
        active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
        note TEXT NOT NULL DEFAULT ''
      ) WITHOUT ROWID;
      PRAGMA user_version = 2;
      COMMIT;
    `);
  } catch (error) {
    await db.execAsync('ROLLBACK').catch(() => undefined);
    throw error;
  }
}
