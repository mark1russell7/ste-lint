import { readFileSync } from "node:fs";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { baseConfig, findVoice, ProseLinter, textVoice, type VoicePlace } from "./core.js";
import * as whole from "./index.js";
import { extractCode } from "./source/code.js";

const DELETED = "The old file was deleted.";
const MERGED = "Two branches got merged.";
const ACTIVE = "I read your message, and the job starts tonight.";

describe("textVoice", () => {
    it("names each passive and each form of \"to be\", and no active sentence", () => {
        const text = `${DELETED} ${ACTIVE} ${MERGED} The report is ready.\n\nIt's late. I wrote it.`;
        expect(textVoice(text)).toEqual({ sentences : 6, passive : [DELETED, MERGED], toBe : [DELETED, "The report is ready.", "It's late."] });
    });

    it("examines a description, which the rule passive-instruction does not", () => {
        const linter = new ProseLinter(baseConfig());
        expect(linter.lintText(DELETED, "a.md").filter((finding) => finding.ruleId === "passive-instruction")).toEqual([]);
        expect(textVoice(DELETED).passive).toEqual([DELETED]);
    });

    it("gives a condition only on the list of \"to be\", and an obligation on the two lists", () => {
        const condition = "If the file is deleted, the job starts again.";
        const obligation = "If the value must be set, I set it.";
        expect(textVoice(`${condition} ${obligation}`)).toEqual({ sentences : 2, passive : [obligation], toBe : [condition, obligation] });
    });

    it("leaves out code and a block quote", () => {
        const text = ["> The file was deleted.", "", "I start `it was deleted` again.", "", "```", "It was deleted.", "```"].join("\n");
        expect(textVoice(text)).toEqual({ sentences : 1, passive : [], toBe : [] });
    });

    it("does not count a label, and counts a short sentence with an end mark", () => {
        expect(textVoice("# The plan\n\nNext step\n\nIt works.\n\nStop (now.)")).toEqual({ sentences : 2, passive : [], toBe : [] });
    });

    it("finds each contraction of \"to be\"", () => {
        for (const text of ["It ain't here.", "Where's the file?", "The door isn't open.", "They're late."]) expect(textVoice(text).toBe, text).toEqual([text]);
        expect(textVoice("The queue has two jobs.").toBe).toEqual([]);
    });

    it("gives an empty voice for a text with no words", () => {
        expect(textVoice("")).toEqual({ sentences : 0, passive : [], toBe : [] });
        expect(textVoice("\n\n---\n")).toEqual({ sentences : 0, passive : [], toBe : [] });
    });

    it("takes the linter of the caller, and is on the two entries", () => {
        expect(textVoice(MERGED, new ProseLinter(baseConfig({ technicalNouns : ["branches"] }))).passive).toEqual([MERGED]);
        expect(whole.textVoice).toBe(textVoice);
    });

    it.each([1, 2, 3])("holds the counts for each mix of sentences (seed %i)", async (seed) => {
        // Each sentence has its known voice, so the test knows the lists of each mix.
        const known = [
            { text : DELETED, passive : true, toBe : true },
            { text : MERGED, passive : true, toBe : false },
            { text : ACTIVE, passive : false, toBe : false },
            { text : "The door is open.", passive : false, toBe : true },
            { text : "Ann sends the form.", passive : false, toBe : false },
        ];
        const part = fc.tuple(fc.constantFrom(...known), fc.constantFrom(" ", "\n", "\n\n", "\n\n- "));
        await fc.assert(fc.property(fc.array(part), (parts) => {
            const all = parts.map(([one]) => one);
            expect(textVoice(parts.map(([one, gap]) => `${one.text}${gap}`).join(""))).toEqual({
                sentences : all.length,
                passive : all.filter((one) => one.passive).map((one) => one.text),
                toBe : all.filter((one) => one.toBe).map((one) => one.text),
            });
        }), { seed, numRuns : 100 });
    });
});

/** The text of a place, cut from the source by its line and column. */
function cut(source : string, place : VoicePlace) : string {
    const starts = [0, ...[...source.matchAll(/\n/g)].map((match) => match.index + 1)];
    return source.slice(starts[place.line - 1]! + place.column - 1, starts[place.endLine - 1]! + place.endColumn - 1);
}

describe("findVoice", () => {
    it("gives the place and the words of each sentence", () => {
        const text = "# The plan\n\nI wrote it. The value must\nbe set, and the door isn't open.\n\n- Two branches got merged.\n";
        const first = { text : "The value must be set, and the door isn't open.", line : 3, column : 13, endLine : 4, endColumn : 33 };
        expect(findVoice(text)).toEqual({
            sentences : 3,
            passive : [{ ...first, words : ["must be set"] }, { text : MERGED, line : 6, column : 3, endLine : 6, endColumn : 27, words : ["got merged"] }],
            toBe : [{ ...first, words : ["be", "isn't"] }],
        });
    });

    it("names each passive of a sentence with two", () => {
        expect(findVoice("The door was opened, and the note was read.").passive[0]!.words).toEqual(["was opened", "was read"]);
    });

    it("agrees with the rule passive-instruction on each step of a list", () => {
        const linter = new ProseLinter(baseConfig());
        const texts = marks().map((mark) => mark.text);
        for (const text of texts) {
            const rule = linter.lintText(`1. ${text}\n`, "a.md").filter((finding) => finding.ruleId === "passive-instruction");
            expect(findVoice(text).passive.flatMap((place) => place.words), text).toEqual(rule.map((finding) => text.slice(finding.column - 4, finding.endColumn - 4)));
        }
    });

    it("reads the doc comments and the JSX text of TypeScript with the linter of the caller", () => {
        const linter = new ProseLinter(baseConfig(), undefined, { extractCode });
        const source = "/**\n * The old file\n * was deleted.\n *\n * > It was cut.\n */\nexport const A = () => <p\n>It was cut.</p>;\n";
        const { passive } = findVoice(source, { linter, path : "a.tsx" });
        expect(passive.map((place) => [place.text, place.line, place.column])).toEqual([[DELETED, 2, 4], ["It was cut.", 8, 2]]);
        expect(findVoice(source, { path : "a.tsx" }).sentences).toBe(0);
    });

    it("reads a changeset with no hash of a changelog", () => {
        const source = `---\n"a": patch\n---\n\n${DELETED}\n\nNext two steps\n`;
        expect(findVoice(source, { path : ".changeset/a.md" })).toMatchObject({ sentences : 1, passive : [{ text : DELETED, line : 5, column : 1 }] });
    });

    it.each([1, 2, 3])("gives places that hold the sentence, for each mix (seed %i)", async (seed) => {
        const part = fc.tuple(fc.constantFrom(DELETED, MERGED, ACTIVE, "The door\nis open."), fc.constantFrom(" ", "\n", "\r\n", "\n\n", "\n\n- "));
        await fc.assert(fc.property(fc.array(part), (parts) => {
            const text = parts.map(([one, gap]) => one + gap).join("");
            const { passive, toBe } = findVoice(text);
            for (const place of [...passive, ...toBe]) {
                expect(cut(text, place).replace(/\s+/g, " ")).toBe(place.text);
                for (const words of place.words) expect(place.text).toContain(words);
            }
            expect(textVoice(text)).toMatchObject({ passive : passive.map((place) => place.text), toBe : toBe.map((place) => place.text) });
        }), { seed, numRuns : 100 });
    });
});

type Mark = {
    readonly kind : string;
    readonly text : string;
    /** The participle of each passive. */
    readonly passive : readonly string[];
    readonly toBe : boolean;
};

function marks() : Mark[] {
    return JSON.parse(readFileSync(new URL("../test/voice-marks.json", import.meta.url), "utf8")) as Mark[];
}

// The marks tell the voice that the grammar gives. They came before the first run of the reader on them.
// Do not change a mark to agree with the reader. When the reader gets better, remove a line of this list and change the README.
const WRONG = [
    "I am tired today.",
    "The team is interested in the result.",
    "She is worried about the date.",
    "The task is complicated.",
    "Was the file deleted?",
    "Why is the gate closed by the guard?",
    "When are the results published?",
    "How was the cake made?",
    "The guests are gone.",
    "If the file is deleted, the job starts again.",
    "The light turns on when the door is opened by a guest.",
    "Once the form is signed, we send the key.",
    "The request was not yet merged.",
    "The house was completely destroyed.",
    "The parts are very carefully packed.",
    "The note was, as always, ignored.",
    "It's got two wheels.",
    "She's finished the book.",
    "The box that was sent to Rome came back.",
    "The wheat was sown in spring.",
    "The cloth was woven by hand.",
];

describe("the marked sentences", () => {
    const isRight = (mark : Mark) : boolean => {
        const { passive, toBe } = findVoice(mark.text);
        return passive.length > 0 === mark.passive.length > 0 && toBe.length > 0 === mark.toBe;
    };

    it("has 60 sentences or more, each one time, with its words", () => {
        const all = marks();
        expect(all.length).toBeGreaterThanOrEqual(60);
        expect(new Set(all.map((mark) => mark.text)).size).toBe(all.length);
        for (const mark of all) {
            expect(textVoice(mark.text).sentences, mark.text).toBe(1);
            for (const word of mark.passive) expect(mark.text).toContain(word);
        }
    });

    it("gets each sentence right but the known ones", () => {
        expect(marks().filter((mark) => !isRight(mark)).map((mark) => mark.text)).toEqual(WRONG);
    });

    it("gives the share of the README", () => {
        const all = marks();
        const right = all.length - WRONG.length;
        const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
        expect(readme).toContain(`right for ${right} of ${all.length} sentences (${Math.round((right / all.length) * 100)}%)`);
    });
});
