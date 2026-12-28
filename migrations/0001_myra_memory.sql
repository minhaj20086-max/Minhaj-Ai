-- MYRA long-term memory schema (Cloudflare D1 / SQLite)
CREATE TABLE IF NOT EXISTS myra_memories (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL DEFAULT 'default',
  source TEXT NOT NULL DEFAULT 'MYRA',
  speaker TEXT NOT NULL DEFAULT 'system',
  content TEXT NOT NULL,
  memory_type TEXT NOT NULL DEFAULT 'conversation',
  embedding TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_myra_memories_owner_time ON myra_memories(owner_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_myra_memories_type ON myra_memories(owner_id, memory_type);
CREATE TABLE IF NOT EXISTS myra_entities (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id TEXT NOT NULL DEFAULT 'default',
  name TEXT NOT NULL,
  entity_type TEXT NOT NULL DEFAULT 'mentioned',
  updated_at TEXT NOT NULL,
  UNIQUE(owner_id, name)
);
CREATE TABLE IF NOT EXISTS myra_relations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id TEXT NOT NULL DEFAULT 'default',
  from_entity TEXT NOT NULL,
  to_entity TEXT NOT NULL,
  relation_type TEXT NOT NULL DEFAULT 'mentioned_together',
  source TEXT NOT NULL DEFAULT 'conversation',
  updated_at TEXT NOT NULL,
  UNIQUE(owner_id, from_entity, to_entity, relation_type)
);
CREATE INDEX IF NOT EXISTS idx_myra_relations_owner ON myra_relations(owner_id);
