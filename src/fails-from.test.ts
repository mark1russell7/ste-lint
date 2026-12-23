import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { mergeWordList, resolveConfig, type SteConfigFile } from "./config.js";
import { settle, utcDay } from "./fails-from.js";
import { formatText, summarize } from "./format.js";
import { Linter } from "./lint.js";
import { runCli } from "./run-cli.js";
import { getRule, RULES, type Rule } from "./rules/index.js";
import { DEFAULT_WORD_LIST, type WordListEntry } from "./word-list.js";

const DAY = "2030-02-01";
const BEFORE = "2030-01-31";
const TEXT = "You should stop.\n";
const config = (file : SteConfigFile = {}) => resolveConfig(file, { root : "/" });
const seen = (file : SteConfigFile, today : string) => new Linter(config(file), undefined, { today }).lintText(TEXT, "a.md").map(({ ruleId, severity, failsFrom }) => [ruleId, severity, failsFrom]);

/** This function gives the rule `modal-verb` a day `failsFrom` while `body` runs, as a new rule has. */
function withNewRule<T>(body : () => T) : T {
    const rule = getRule("modal-verb") as { -readonly [Key in keyof Rule] : Rule[Key] };
    rule.failsFrom = DAY;
    try {
        return body();
    } finally {
        delete rule.failsFrom;
    }
}

afterEach(() => {
    vi.useRealTimers();
});

describe("a new rule", () => {
    it("gives warnings before its day, and errors from its day", () => {
        withNewRule(() => {
            expect(seen({}, BEFORE)).toEqual([["modal-verb", "warning", DAY]]);
            expect(seen({}, DAY)).toEqual([["modal-verb", "error", undefined]]);
        });
    });

    it("obeys the severity of the configuration at once", () => {
        withNewRule(() => expect(seen({ rules : { "modal-verb" : "error" } }, BEFORE)).toEqual([["modal-verb", "error", undefined]]));
        expect(settle({ override : null, severity : "warning", failsFrom : undefined, today : DAY })).toEqual({ severity : "warning" });
    });

    it("does not fail the command line before its day, also with --max-warnings 0", () => {
        const root = mkdtempSync(join(tmpdir(), "ste-new-rule-"));
        try {
            writeFileSync(join(root, "README.md"), TEXT);
            const run = (now : string) => {
                vi.useFakeTimers({ now : new Date(now), toFake : ["Date"] });
                let output = "";
                const code = runCli(["--max-warnings", "0", "README.md"], { cwd : root, env : {}, stdout : (text) => { output += text; }, stderr : (text) => { output += text; } });
                return { code, output };
            };
            withNewRule(() => {
                const early = run("2030-01-31T23:59:59Z");
                expect(early.code).toBe(0);
                expect(early.output).toContain(`It counts from ${DAY}.`);
                expect(run("2030-02-01T00:00:00Z").code).toBe(1);
            });
        } finally {
            rmSync(root, { recursive : true, force : true });
        }
    });
});

describe("a new entry of the word list", () => {
    const entry : WordListEntry = { ...DEFAULT_WORD_LIST[0]!, id : "stop", match : ["stop"], failsFrom : DAY };
    const lint = (entries : readonly WordListEntry[], today : string) => new Linter({ ...config({ rules : { "modal-verb" : "off" } }), wordList : entries }, undefined, { today }).lintText(TEXT, "a.md");

    it("gives warnings before its day, and errors from its day", () => {
        const early = lint([entry], BEFORE);
        expect(early.map((finding) => [finding.severity, finding.failsFrom])).toEqual([["warning", DAY]]);
        expect(formatText(early, summarize(early, 1))).toContain(`It counts from ${DAY}.`);
        expect(lint([entry], DAY).map((finding) => [finding.severity, finding.failsFrom])).toEqual([["error", undefined]]);
    });

    it("keeps its day when the configuration changes only its text, and loses it when the configuration sets a severity", () => {
        expect(mergeWordList([entry], [{ id : "stop", note : "x" }])[0]!.failsFrom).toBe(DAY);
        expect(mergeWordList([entry], [{ id : "stop", severity : "error" }])[0]!.failsFrom).toBeUndefined();
    });
});

describe("the days of the rules", () => {
    // The rules and entries that are older than the day `failsFrom`. Do not add an ID here: give the new rule or entry the day.
    const OLD_RULES = new Set<string>([
        "sentence-length", "paragraph-length", "modal-verb", "semicolon", "latin-abbreviation", "about-quantity", "word-list", "gendered-pronoun",
        "first-person", "passive-instruction", "noun-cluster", "missing-subject", "doc-subject", "ing-verb", "unknown-word",
    ]);
    const OLD_ENTRIES = new Set<string>([
        "utilize", "initiate", "ensure", "via", "leverage", "facilitate", "commence", "terminate", "obtain", "assist", "modify", "indicate",
        "demonstrate", "perform", "attempt", "numerous", "additional", "additionally", "regarding", "hence", "prior to", "in order to",
        "due to the fact that", "due to", "in the event that", "at this point in time", "in an effort to", "for the purpose of", "with respect to",
        "as well as", "a number of", "is able to", "such as", "follow these steps", "however", "therefore", "whether or not", "allow", "require",
        "provided that", "provide", "execute", "create", "kill", "displays", "display", "returns", "return", "call", "ran", "run", "see", "simple",
        "just", "basically", "please", "currently", "never",
    ]);

    it("are present and correct for each new rule and each new entry", () => {
        const isDay = (day : string | undefined) : boolean => day !== undefined && !Number.isNaN(Date.parse(`${day}T00:00:00Z`)) && utcDay(new Date(`${day}T00:00:00Z`)) === day;
        const missing = (items : readonly { readonly id : string; readonly failsFrom? : string }[], old : ReadonlySet<string>) =>
            items.filter((item) => item.failsFrom === undefined ? !old.has(item.id) : !isDay(item.failsFrom)).map((item) => item.id);
        expect(missing(RULES, OLD_RULES)).toEqual([]);
        expect(missing(DEFAULT_WORD_LIST, OLD_ENTRIES)).toEqual([]);
        expect(missing([{ id : "new" }, { id : "bad", failsFrom : "soon" }, { id : "good", failsFrom : DAY }], new Set())).toEqual(["new", "bad"]);
    });
});
