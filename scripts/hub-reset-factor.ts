import { Pool } from "pg";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";

/**
 * Hub, step 4 (07/12/2026): the last way back into the hub, for an owner who
 * lost both the phone and the backup codes and has no other owner to reset
 * them. It runs on the server, with the database's address: whoever can run it
 * could read the base anyway. The removal is journaled like a reset from the
 * screen, and the owner sets the application up again at the next visit.
 */
const db = new Pool({ connectionString: process.env.DATABASE_URL });
const rl = createInterface({ input: stdin, output: stdout });
try {
  const email = (await rl.question("Adresse email du gestionnaire : "))
    .trim()
    .toLowerCase();
  const user = (
    await db.query('SELECT id FROM "user" WHERE lower(email)=$1', [email])
  ).rows[0] as { id: string } | undefined;
  if (!user) throw new Error("Compte introuvable");
  const sure = (
    await rl.question("Retirer sa double authentification ? Tapez OUI : ")
  ).trim();
  if (sure !== "OUI") throw new Error("Annulé");
  const c = await db.connect();
  try {
    await c.query("BEGIN");
    await c.query("DELETE FROM operator_second_factor WHERE user_id=$1", [
      user.id,
    ]);
    await c.query("DELETE FROM operator_hub_unlock WHERE user_id=$1", [
      user.id,
    ]);
    await c.query(
      "INSERT INTO platform_action(operator_id,kind,payload) VALUES($1,'hub.factor_reset',$2)",
      [user.id, JSON.stringify({ userId: user.id, from: "server" })],
    );
    await c.query(
      "INSERT INTO security_event(kind,severity,actor_id,source,details) VALUES('operator.factor_reset','critical',$1,'script',$2)",
      [user.id, JSON.stringify({ target: user.id })],
    );
    await c.query("COMMIT");
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
  console.log(
    "Fait : la double authentification sera remise en place à la prochaine visite du hub.",
  );
} finally {
  rl.close();
  await db.end();
}
