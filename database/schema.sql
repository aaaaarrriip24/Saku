PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS workspaces (
 id TEXT PRIMARY KEY NOT NULL,
 name TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS transactions (
 workspace_id TEXT NOT NULL REFERENCES workspaces(id),
 id TEXT NOT NULL,
 date TEXT NOT NULL CHECK (date(date) IS NOT NULL AND date(date)=date),
 type TEXT NOT NULL CHECK(type IN ('Masuk','Keluar')),
 amount INTEGER NOT NULL CHECK(amount BETWEEN 1 AND 999999999999999),
 name TEXT NOT NULL CHECK(length(trim(name))>0),
 category TEXT NOT NULL,
 method TEXT NOT NULL CHECK(method IN ('Tunai','Non Tunai','QRIS')),
 created_at TEXT DEFAULT CURRENT_TIMESTAMP,
 updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
 PRIMARY KEY(workspace_id,id)
) STRICT;
CREATE TABLE IF NOT EXISTS receipts (
 workspace_id TEXT NOT NULL,
 transaction_id TEXT NOT NULL,
 photo BLOB,
 mime_type TEXT,
 raw TEXT,
 PRIMARY KEY(workspace_id,transaction_id),
 FOREIGN KEY(workspace_id,transaction_id) REFERENCES transactions(workspace_id,id) ON DELETE CASCADE
) STRICT;
CREATE INDEX IF NOT EXISTS by_date ON transactions(workspace_id,date,type,amount);
CREATE INDEX IF NOT EXISTS by_category ON transactions(workspace_id,category,date);
