import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { resolveConfig, type SteConfigFile } from "../config.js";
import { Linter } from "../lint.js";
import { isCodeWord } from "./code-font.js";

const lint = (text : string, file : SteConfigFile = {}, name = "doc.md") =>
    new Linter(resolveConfig({ rules : { "code-font" : "error" }, ...file }, { root : "/" })).lintText(text, name).filter((finding) => finding.ruleId === "code-font");
const found = (text : string, file : SteConfigFile = {}) : string[] => lint(text, file).map((finding) => text.slice(finding.column - 1, finding.endColumn - 1));

describe("code-font", () => {
    it("reports code and file names that are not in code font", () => {
        expect(found("Call run() from src/main.ts and set max_old_space.")).toEqual(["run()", "src/main.ts", "max_old_space"]);
        expect(found("The field typeCheck of package.json starts @scope/tool with --strict.")).toEqual(["typeCheck", "package.json", "@scope/tool", "--strict"]);
        expect(lint("Read package.json first.")[0]).toMatchObject({ severity : "error", message : expect.stringContaining("`package.json`") });
    });

    it("does not report code spans, code blocks, links and quoted text", () => {
        expect(found("Call `run()` from `src/main.ts`, and read \"package.json\".")).toEqual([]);
        expect(found("Read [the guide](docs/guide.md) at https://example.com/a_b/index.html.")).toEqual([]);
        expect(found("```sh\nnode src/main.ts --strict\n```")).toEqual([]);
    });

    it("does not report names, versions, abbreviations and usual words with a slash", () => {
        for (const word of ["GitHub", "TypeScript", "Node.js", "Three.js", "I/O", "and/or", "v1.2.3", "HTTP2", "macOS", "iOS", "iPhone", "main-thread", "APIs", "1.5", "README", "example.com"]) expect(isCodeWord(word), word).toBe(false);
    });

    it("reports a command of a known program", () => {
        expect(found("Start pnpm install, then npm publish.")).toEqual(["pnpm install", "npm publish"]);
        expect(lint("Start git push now.")[0]!.message).toContain("`git push`");
        expect(found("Start `pnpm install` first.")).toEqual([]);
    });

    it("does not report a program name in prose, or a command of the glossary", () => {
        expect(found("A git commit goes to npm. The pnpm version is in git. Read the git log.")).toEqual([]);
        expect(found("Each npm publish has a record.", { technicalNouns : ["npm publish"] })).toEqual([]);
    });

    it("accepts a word of the project glossary", () => {
        expect(found("The jsDelivr page.")).toEqual(["jsDelivr"]);
        expect(found("The jsDelivr page.", { properNouns : ["jsDelivr"] })).toEqual([]);
    });

    it("examines doc comments, headings and table cells", () => {
        expect(lint("/** This function reads package.json. */\nexport const x = 1;\n", {}, "a.ts")).toHaveLength(1);
        expect(found("# The file package.json")).toEqual(["package.json"]);
        expect(lint("| File |\n| --- |\n| package.json |\n")).toHaveLength(1);
    });

    it("is on in the configuration of this repository", () => {
        const file = JSON.parse(readFileSync(new URL("../../ste.config.json", import.meta.url), "utf8")) as SteConfigFile;
        const findings = new Linter(resolveConfig(file, { root : "/" })).lintText("Read package.json first.", "README.md");
        expect(findings).toEqual([expect.objectContaining({ ruleId : "code-font", severity : "error" })]);
    });

    it("is off with no setting", () => {
        expect(new Linter(resolveConfig({}, { root : "/" })).lintText("Read package.json first.", "doc.md")).toEqual([]);
    });
});
