import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { baseConfig, ProseLinter, textVoice } from "./core.js";
import * as whole from "./index.js";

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
