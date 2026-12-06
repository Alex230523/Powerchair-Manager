import { afterEach, describe, expect, it } from "vitest";
import {
  dataKeyFingerprint,
  parseDataKey,
  seal,
  sealedFingerprint,
  unseal,
} from "../src/domains/notifications/crypto";
import { checkDataKeys } from "../src/domains/notifications/data-key-check";

// Clés de test seulement : elles ne protègent rien.
const KEY_A = Buffer.alloc(32, 1).toString("base64");
const KEY_B = Buffer.alloc(32, 2).toString("base64");
const saved = { ...process.env };
function env(values: Record<string, string | undefined>) {
  for (const [k, v] of Object.entries(values)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
}
afterEach(() => {
  for (const k of [
    "PFM_DATA_KEY",
    "PFM_DATA_KEY_PREVIOUS",
    "BETTER_AUTH_SECRET",
  ]) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

describe("clé des données sensibles (docs/CHIFFREMENT-SANTE.md, étape 1)", () => {
  it("écrit au format pfm2 avec l'empreinte de la clé, et lie la valeur à sa ligne", () => {
    env({ PFM_DATA_KEY: KEY_A, BETTER_AUTH_SECRET: undefined });
    const value = seal({ impairment: "Amyotrophie" }, "player-health:1");
    expect(value).not.toContain("Amyotrophie");
    expect(
      value.startsWith("pfm2." + parseDataKey(KEY_A).fingerprint + "."),
    ).toBe(true);
    expect(unseal(value, "player-health:1")).toEqual({
      impairment: "Amyotrophie",
    });
    expect(() => unseal(value, "player-health:2")).toThrow();
  });

  it("ne dépend plus du secret des sessions : changer BETTER_AUTH_SECRET ne perd rien", () => {
    env({ PFM_DATA_KEY: KEY_A, BETTER_AUTH_SECRET: "a".repeat(40) });
    const value = seal("note", "care:1");
    env({ BETTER_AUTH_SECRET: "b".repeat(40) });
    expect(unseal(value, "care:1")).toBe("note");
  });

  it("lit encore l'ancien format, et l'écrit tant que la clé n'est pas posée", () => {
    env({ PFM_DATA_KEY: undefined, BETTER_AUTH_SECRET: "a".repeat(40) });
    const legacy = seal("ancien", "x");
    expect(sealedFingerprint(legacy)).toBe("legacy");
    env({ PFM_DATA_KEY: KEY_A });
    expect(unseal(legacy, "x")).toBe("ancien");
  });

  it("pendant une rotation, lit l'ancienne clé et écrit avec la nouvelle", () => {
    env({ PFM_DATA_KEY: KEY_A });
    const old = seal("v", "x");
    env({ PFM_DATA_KEY: KEY_B, PFM_DATA_KEY_PREVIOUS: KEY_A });
    expect(unseal(old, "x")).toBe("v");
    expect(sealedFingerprint(seal("v", "x"))).toBe(
      parseDataKey(KEY_B).fingerprint,
    );
  });

  it("refuse une clé absente ou mal copiée en le nommant", () => {
    env({ PFM_DATA_KEY: KEY_A });
    const value = seal("v", "x");
    env({ PFM_DATA_KEY: KEY_B, PFM_DATA_KEY_PREVIOUS: undefined });
    expect(() => unseal(value, "x")).toThrow("DATA_KEY_UNKNOWN");
    env({ PFM_DATA_KEY: "trop-courte" });
    expect(() => seal("v", "x")).toThrow("PFM_DATA_KEY_INVALID");
  });

  it("l'empreinte est stable et ne révèle pas la clé", () => {
    const key = Buffer.alloc(32, 7);
    expect(dataKeyFingerprint(key)).toMatch(/^[0-9a-f]{12}$/);
    expect(dataKeyFingerprint(key)).toBe(
      dataKeyFingerprint(Buffer.alloc(32, 7)),
    );
    expect(key.toString("base64")).not.toContain(dataKeyFingerprint(key));
  });

  it("signale une base chiffrée avec une clé absente", async () => {
    const a = parseDataKey(KEY_A);
    const query = async () => ({
      rows: [
        { fingerprint: "legacy", n: 2 },
        { fingerprint: "ffffffffffff", n: 1 },
      ],
    });
    const report = await checkDataKeys(query, { current: a, previous: null });
    expect(report.unknown).toEqual(["ffffffffffff"]);
    expect(report.current).toBe(a.fingerprint);
  });
});
