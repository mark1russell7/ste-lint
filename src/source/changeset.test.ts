import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { resolveConfig } from "../config.js";
import { Linter } from "../lint.js";
import type { Finding } from "../types.js";
import { isChangesetPath } from "./changeset.js";

const linter = new Linter(resolveConfig({}, { root : "/" }));
const FRONT = "---\n\"some-package\": patch\n---\n\n";
const PATH = ".changeset/blue-cats-run.md";

/** A description with `count` words. */
const sentence = (count : number) : string => `The tool ${"reads the file and ".repeat(count).split(" ").slice(0, count - 3).join(" ")} files.`;

/** The changelog line of a changeset, by the default format of Changesets (`@changesets/changelog-git`). */
function changelogLine(body : string) : string {
    const [first, ...rest] = body.trim().split(/\r?\n/).map((line) => line.trimEnd());
    return [`- 89abcde: ${first}`, ...rest.map((line) => `  ${line}`)].join("\n");
}

const position = (finding : Finding) : string => `${finding.line}:${finding.column}-${finding.endLine}:${finding.endColumn}`;

describe("isChangesetPath", () => {
    it("accepts the Markdown files directly in a .changeset folder", () => {
        for (const path of [PATH, "/repo/.changeset/a.md", "C:\\repo\\.changeset\\a.md", ".changeset/a.MD"]) expect(isChangesetPath(path), path).toBe(true);
    });

    it("rejects the other files", () => {
        for (const path of [".changeset/README.md", ".changeset/config.json", ".changeset/old/a.md", "docs/a.md", "my.changeset/a.md", ".changeset/a.mdx"]) {
            expect(isChangesetPath(path), path).toBe(false);
        }
    });
});

describe("a changeset", () => {
    it("counts the commit hash of the changelog as a word of the first sentence", () => {
        expect(sentence(25).split(" ")).toHaveLength(25);
        expect(linter.lintText(FRONT + sentence(24), PATH)).toEqual([]);
        const findings = linter.lintText(FRONT + sentence(25), PATH);
        expect(findings.map((finding) => [finding.ruleId, finding.severity])).toEqual([["sentence-length", "error"]]);
        expect(findings[0]!.message).toContain("26 words");
        // The finding is at the text of the file, not at the added hash.
        expect(position(findings[0]!)).toBe(`5:1-5:${sentence(25).length + 1}`);
    });

    it("counts the hash only in the first sentence", () => {
        expect(linter.lintText(`${FRONT}The tool is new. ${sentence(25)}\n\n${sentence(25)}\n`, PATH)).toEqual([]);
    });

    it("starts at the first line with text, with each line end", () => {
        const text = `${FRONT}\n\n  ${sentence(25)}\n`;
        expect(linter.lintText(text, PATH).map(position)).toEqual([`7:3-7:${sentence(25).length + 3}`]);
        expect(linter.lintText(text.replaceAll("\n", "\r\n"), PATH).map(position)).toEqual([`7:3-7:${sentence(25).length + 3}`]);
    });

    it("stays plain Markdown when no changelog gets its text", () => {
        const long = sentence(25);
        expect(linter.lintText(`---\n---\n\n${long}`, PATH)).toEqual([]);
        expect(linter.lintText(long, PATH)).toEqual([]);
        expect(linter.lintText(FRONT + long, ".changeset/README.md")).toEqual([]);
        expect(linter.lintText(FRONT + long, "docs/page.md")).toEqual([]);
        for (const empty of ["", "---", "---\n---", FRONT, FRONT + "\n \n"]) expect(linter.lintText(empty, PATH)).toEqual([]);
    });

    it("gives the findings of its changelog line, at the same characters", async () => {
        const piece = fc.constantFrom(
            sentence(25), sentence(26), sentence(24), "You should utilize the tool; it is simple.", "Start the tool.", "", "",
            "- The first item may fail.", "- A second item.", "  More text of the item, e.g. a word.", "## Part", "1. Remove the file prior to the start.",
            "```ts", "    indented should", "<!-- ste-disable-next modal-verb -->", "<!-- ste-disable -->", "<!-- ste-enable -->", "> A quote should stay.", "| a | b |", "| --- | --- |", "`code` in the text should stay.  ",
        );
        await fc.assert(fc.property(fc.array(piece, { minLength : 1, maxLength : 10 }), fc.boolean(), (pieces, crlf) => {
            const body = pieces.join("\n").trim();
            fc.pre(body !== "");
            const line = changelogLine(body);
            const file = (FRONT + body).replaceAll("\n", crlf ? "\r\n" : "\n");
            // Each line of the changelog has 2 added characters, and its first line has 11. The front matter has 4 lines.
            const back = (at : number, column : number) : string => `${at + 4}:${Math.max(column - (at === 1 ? 11 : 2), 1)}`;
            const expected = linter.lintText(line, "CHANGELOG.md").map((finding) =>
                [finding.ruleId, finding.message, `${back(finding.line, finding.column)}-${back(finding.endLine, finding.endColumn)}`]);
            expect(linter.lintText(file, PATH).map((finding) => [finding.ruleId, finding.message, position(finding)])).toEqual(expected);
        }), { seed : 20261222, numRuns : 500 });
    });
});
