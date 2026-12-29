import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { parseCode } from "./parse.js";

const texts = (source : string, fileName : string) : string[] =>
    parseCode(source, fileName).comments.map((comment) => source.slice(comment.pos, comment.end));

describe("parseCode", () => {
    it("finds line, block and doc comments, but not comment syntax in strings, templates or regular expressions", () => {
        const source = [
            "#!/usr/bin/env node",
            "// line",
            "/* block */",
            "/** doc */",
            "const a = \"/** not a comment */\";",
            "const b = `/** ${a} */`;",
            "const c = /\\/\\*\\* x \\*\\//;",
            "/**/ const d = 1;",
            "function f(/** inline doc */ x : number) { return x; }",
            "/** at the end */",
        ].join("\n");
        const comments = parseCode(source, "a.ts").comments.map((comment) => [comment.kind, source.slice(comment.pos, comment.end)]);
        expect(comments).toEqual([
            ["line", "// line"],
            ["block", "/* block */"],
            ["doc", "/** doc */"],
            ["block", "/**/"],
            ["doc", "/** inline doc */"],
            ["doc", "/** at the end */"],
        ]);
    });

    it("parses TSX, and does not read JSX text as a comment", () => {
        const source = "/** Doc. */\nexport const A = () => <div>/** text */</div>;\n";
        expect(parseCode(source, "a.tsx").comments.map((comment) => source.slice(comment.pos, comment.end))).toEqual(["/** Doc. */"]);
    });

    it("parses JavaScript files", () => {
        expect(parseCode("/** Doc. */\nexport const a = 1;", "a.mjs").comments).toHaveLength(1);
        expect(parseCode("/** Doc. */\nconst A = <b/>;", "a.jsx").comments).toHaveLength(1);
    });

    it("ends a line comment before a Windows line end", () => {
        expect(texts("// one\r\n/** Two. */\r\nconst a = 1;", "a.ts")).toEqual(["// one", "/** Two. */"]);
    });

    it("does not read an HTML comment of a script as a comment", () => {
        expect(texts("<!-- html\n/** Doc. */\nvar a = 1;", "a.js")).toEqual(["/** Doc. */"]);
    });

    it.each([
        ["a decorator of a parameter", "a.ts", "class A { constructor(@Inject() readonly b : B) {} }"],
        ["a decorator after export", "a.ts", "export @tag class A { @log accessor b = 1; }"],
        ["a decorator before export", "a.ts", "@tag export class A {}"],
        ["a type assertion with angle brackets", "a.ts", "const a = <string>b;"],
        ["a generic arrow function in TSX", "a.tsx", "const a = <T,>(b : T) => <p>{b}</p>;"],
        ["a component with type arguments", "a.tsx", "const a = <Table<Row> title=\"Rows\" />;"],
        ["a type predicate", "a.ts", "const a = (b : unknown) : b is string => typeof b === \"string\";"],
        ["satisfies, enum, namespace and import type", "a.mts", "import type { A } from \"a\"; enum B { C } namespace D { export const e = {} satisfies A; }"],
        ["a using declaration", "a.ts", "{ using a = open(); }"],
        ["await and return at the top level", "a.mjs", "await a; return;"],
        ["an import with attributes", "a.ts", "import a from \"./a.json\" with { type : \"json\" };"],
        ["a declaration of a name two times", "a.ts", "const a = 1; const a = 2;"],
        ["a CommonJS TypeScript file", "a.cts", "import a = require(\"a\"); export = a;"],
    ])("parses %s", (_name, fileName, source) => {
        const parsed = parseCode(`/** Doc. */\n${source}\n/** End. */`, fileName);
        expect(parsed.syntaxError).toBeNull();
        expect(parsed.program).not.toBeNull();
        expect(parsed.comments).toHaveLength(2);
    });

    it("finds the comments of a file with a syntax error, and gives the error", () => {
        const source = "/** Returns a. */\nfoo() : void;\nconst b = \"/* no */\"; // ste-disable\n/** Open";
        const parsed = parseCode(source, "a.ts");
        expect(parsed.program).toBeNull();
        expect(parsed.syntaxError).toMatch(/\(\d+:\d+\)$/);
        expect(parsed.comments.map(({ kind, pos, end }) => [kind, source.slice(pos, end)])).toEqual([
            ["doc", "/** Returns a. */"],
            ["line", "// ste-disable"],
            ["doc", "/** Open"],
        ]);
    });

    it("finds each comment and no other text, also after a syntax error", async () => {
        const comment = fc.constantFrom("/** Doc. */", "/* block */", "/**/", "// line", "/** a\n * b */", "/* // */");
        const code = fc.constantFrom(
            "const a = \"/** no */\";", "const b = '// no';", "const c = `/* ${1} // */`;", "const d = /\\/\\*[/*]/;",
            "const e = 4 / 2;", "if (a) { b(); }", "const f = (g : string) => g;", "type H = { i : string };",
        );
        const jsx = fc.constantFrom("const j = <p>/* no */ {k /* yes */} // no</p>;", "const l = <a href=\"//no\">{/* yes */}</a>;");
        const piece = fc.oneof(comment.map((text) => ({ text, isComment : true })), fc.oneof(code, jsx).map((text) => ({ text, isComment : false })));
        await fc.assert(fc.property(fc.array(piece, { maxLength : 12 }), fc.boolean(), (pieces, broken) => {
            const expected = pieces.flatMap(({ text, isComment }) => isComment ? [text] : text.includes("yes") ? ["/* yes */"] : []);
            const source = pieces.map(({ text }) => text).join("\n") + (broken ? "\nconst = ;" : "");
            const parsed = parseCode(source, "a.tsx");
            expect(parsed.syntaxError === null).toBe(!broken);
            expect(parsed.comments.map(({ pos, end }) => source.slice(pos, end))).toEqual(expected);
        }), { seed : 20261222, numRuns : 300 });
    });
});
