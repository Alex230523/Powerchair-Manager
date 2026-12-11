import { afterEach, describe, expect, it } from "vitest";
import {
  dataKeyFingerprint,
  keyedHash,
  parseDataKey,
  reseal,
  seal,
  sealedFingerprint,
  unseal,
} from "../src/domains/notifications/crypto";
import { checkDataKeys } from "../src/domains/notifications/data-key-check";
import { legacySeal } from "./support/legacy-seal";

// Clés de test seulement : elles ne protègent rien.
const KEY_A = Buffer.alloc(32, 1).toString("base64");
const KEY_B = Buffer.alloc(32, 2).toString("base64");
const saved: Record<string, string | undefined> = { ...process.env, NODE_ENV: process.env.NODE_ENV ?? "test" };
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

  it("ne lit plus l'ancien format dans l'application, et ne l'écrit plus jamais (étape 6)", () => {
    env({ PFM_DATA_KEY: KEY_A, BETTER_AUTH_SECRET: "a".repeat(40) });
    const legacy = legacySeal("ancien", "x");
    expect(sealedFingerprint(legacy)).toBe("legacy");
    expect(() => unseal(legacy, "x")).toThrow("SEALED_LEGACY_RETIRED");
    // Sans clé, un test unitaire chiffre avec une clé jetable, au format pfm2.
    env({ PFM_DATA_KEY: undefined, NODE_ENV: "test" });
    const sealed = seal("v", "x");
    expect(sealed.startsWith("pfm2.")).toBe(true);
    expect(unseal(sealed, "x")).toBe("v");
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

  it("hors des tests unitaires, refuse d'écrire sans clé (étape 2)", () => {
    env({
      PFM_DATA_KEY: undefined,
      BETTER_AUTH_SECRET: "a".repeat(40),
      NODE_ENV: "production",
    });
    expect(() => seal("v", "x")).toThrow("DATA_KEY_MISSING");
  });

  it("rechiffre octet pour octet avec la clé d'écriture, et laisse ce qui l'est déjà", () => {
    env({ PFM_DATA_KEY: KEY_A, BETTER_AUTH_SECRET: "a".repeat(40), NODE_ENV: "test" });
    // L'ancien format ne se convertit plus que par ce chemin (key:rekey).
    const legacy = legacySeal({ a: "é", b: [1, 2] }, "x");
    const next = reseal(legacy, "x")!;
    expect(sealedFingerprint(next)).toBe(parseDataKey(KEY_A).fingerprint);
    expect(unseal(next, "x")).toEqual({ a: "é", b: [1, 2] });
    expect(reseal(next, "x")).toBeNull();
    expect(() => reseal(legacy, "y")).toThrow();
  });

  it("l'empreinte d'une valeur suit la clé des données, pas le secret des sessions", () => {
    const a = parseDataKey(KEY_A),
      b = parseDataKey(KEY_B);
    env({ BETTER_AUTH_SECRET: "a".repeat(40) });
    const h = keyedHash("tax-national", "org:85073003328", a);
    env({ BETTER_AUTH_SECRET: "b".repeat(40) });
    expect(keyedHash("tax-national", "org:85073003328", a)).toBe(h);
    expect(keyedHash("tax-national", "org:85073003328", b)).not.toBe(h);
  });
});
