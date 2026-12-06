import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { listDocs } from "../scripts/docs-list.mjs";

/**
 * 06/12/2026: docs/README.md no longer lists each document (a shared list put
 * every open PR in conflict). A document is found by its folder and its title,
 * so each one starts with « # Title ».
 */
describe("docs", () => {
  it("starts every document with its title", () => {
    const untitled = listDocs()
      .filter((d) => !d.title)
      .map((d) => d.path);
    expect(untitled, "start the file with « # Title »").toEqual([]);
  });
  it("keeps the summary free of the dated list", () => {
    expect(readFileSync("docs/README.md", "utf8")).not.toMatch(
      /\]\(evolutions\/\d{4}-/,
    );
  });
});
