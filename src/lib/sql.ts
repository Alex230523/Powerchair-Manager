/**
 * Security (06/11/2026): a search typed by someone is matched as text. In a
 * LIKE pattern, % and _ are wildcards and \ escapes them (PostgreSQL's default
 * escape character): they are escaped, so « 50% » looks for « 50% ». The value
 * always goes to the database as a parameter, never inside the SQL text.
 */
export const escapeLike = (s: string) => s.replace(/[\\%_]/g, (m) => "\\" + m);

/**
 * Performance (09/12/2026, docs/PERFORMANCE.md): the client, with each identical
 * SELECT (same text, same values) sent once. For a pass that only reads, where
 * a rights check repeated per row asks the same thing again (the person's
 * profiles, their account, their mandates). Never for a pass that writes: a
 * read after a change would get the answer from before it.
 */
export function sameReadsOnce<
  C extends { query: (...args: never[]) => unknown },
>(client: C): C {
  const seen = new Map<string, unknown>();
  const send = client.query.bind(client) as (
    text: unknown,
    values?: unknown,
  ) => unknown;
  const query = (text: unknown, values?: unknown) => {
    if (
      typeof text !== "string" ||
      !/^\s*select\b/i.test(text) ||
      (values !== undefined && !Array.isArray(values))
    )
      return send(text, values);
    const key = text + "\u0000" + JSON.stringify(values ?? []);
    if (!seen.has(key)) seen.set(key, send(text, values));
    return seen.get(key);
  };
  return new Proxy(client, {
    get: (target, name) =>
      name === "query" ? query : Reflect.get(target, name),
  });
}
