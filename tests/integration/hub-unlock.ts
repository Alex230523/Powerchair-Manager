import type { Pool, PoolClient } from "pg";

/**
 * Hub, step 4 (07/12/2026): the hub opens only in a session where the
 * operator gave the code of double authentication. The tests of the console
 * that are not about that door open it for every session already written, as
 * a code typed in each of them would; tests/integration/hub-security.integration.ts
 * checks the door itself.
 */
export async function unlockHub(db: Pool | PoolClient) {
  await db.query(`INSERT INTO operator_hub_unlock(session_id,user_id,method) SELECT id,"userId",'code' FROM session ON CONFLICT (session_id) DO NOTHING`);
}
