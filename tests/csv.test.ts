import { describe, expect, it } from "vitest";
import { csvToObjects, parseCsv } from "../lib/csv";

describe("parseCsv", () => {
  it("reads quoted fields with commas and escaped quotes", () => {
    const rows = parseCsv('a,b\n"x, y","say ""hi"""\n');
    expect(rows).toEqual([["a", "b"], ["x, y", 'say "hi"']]);
  });

  it("handles Windows line endings and a missing final newline", () => {
    expect(parseCsv("a,b\r\n1,2")).toEqual([["a", "b"], ["1", "2"]]);
  });

  it("keeps a line break inside quotes", () => {
    expect(parseCsv('a\n"line1\nline2"\n')).toEqual([["a"], ["line1\nline2"]]);
  });

  it("rejects an unclosed quote", () => {
    expect(() => parseCsv('a\n"oops\n')).toThrow();
  });
});

describe("csvToObjects", () => {
  it("maps rows to the header and turns empty fields into null", () => {
    expect(csvToObjects("tag,dimensions,facts\nEquity,,17590\n")).toEqual([
      { tag: "Equity", dimensions: null, facts: "17590" },
    ]);
  });

  it("reports a row with the wrong number of fields", () => {
    expect(() => csvToObjects("a,b\n1\n")).toThrow(/row 2/);
  });
});
