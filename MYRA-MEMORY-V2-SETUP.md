# MYRA Memory V2 setup
This release adds:
- IndexedDB local-first memory (survives page reloads; independent of localStorage quota).
- Episodic records for user messages and assistant replies.
- Lightweight semantic retrieval using normalized token-hash vectors and cosine similarity. This is a practical baseline, not a transformer embedding model.
- Knowledge-graph entities and co-mention relations.
- Optional cross-device cloud sync and server-side vector retrieval through Cloudflare D1.

## Enable cloud sync (one-time Cloudflare setup)
The browser memory works immediately. Cloud sync remains OFF until a D1 database is provisioned and bound:
1. In the Cloudflare dashboard, create a D1 database named `myra-memory`.
2. Copy its database ID.
3. Add this binding to `wrangler.toml`:
   ```toml
   [[d1_databases]]
   binding = "MYRA_MEMORY_DB"
   database_name = "myra-memory"
   database_id = "PASTE_REAL_DATABASE_ID"
   migrations_dir = "migrations"
   ```
4. Apply `migrations/0001_myra_memory.sql` with `npx wrangler d1 migrations apply myra-memory --remote`, then deploy the Worker.
5. Check `/api/memory/status`. It must report `cloudEnabled: true`.

No Redis server is added: D1 is the durable source of truth and browser IndexedDB is the fast local cache. A separate Redis dependency would add another account/secret and duplicate caching without improving this small free-first deployment. Memory is private to the app's current default owner scope; add authenticated per-user owner IDs before enabling public multi-user accounts.
