/**
 * The voice of a text: the sentences in the passive voice, and the sentences
 * with a form of "to be". The rule `passive-instruction` examines only
 * instructions. This module examines each sentence, so a tool can give a
 * writer the share of the active sentences.
 *
 * - The rule and this module share one split of sentences (`ProseLinter.units`), one search (`findPassives`) and one
 *   list of the forms of "to be" (`BE_FORMS`). Thus a heuristic of the rule is also a heuristic here.
 * - The search does not find "was not yet merged". It leaves out a condition ("if the file is deleted"), because that
 *   shows a state. Such a sentence has a form of "to be", so the second list has it.
 * - Code, quoted text and a block quote do not count: they are not the words of the writer.
 * - A short text with no end mark ("Next step", a table cell) is a label and not a sentence.
 * - The file `test/voice-marks.json` has sentences with their voice, which a person can check. The tests hold the share
 *   that this module gets right.
 */

import { baseConfig } from "./config-core.js";
import { ProseLinter } from "./engine.js";
import { surface } from "./rules/rule.js";
import { isChangesetPath } from "./source/changeset.js";
import { LineIndex } from "./source/lines.js";
import { findPassives, showsAction } from "./text/grammar.js";
import { isWord } from "./text/tokens.js";
import { BE_FORMS } from "./text/words.js";
import type { ProseUnit } from "./units.js";

/** One sentence of a voice, with its place. Lines and columns start at 1. The end is the place after the last character. */
export type VoicePlace = {
    /** The sentence on one line, with one space between two words. */
    readonly text : string;
    readonly line : number;
    readonly column : number;
    readonly endLine : number;
    readonly endColumn : number;
    /** The words that put the sentence on the list: each passive ("was deleted") or each form of "to be" ("was"). */
    readonly words : readonly string[];
};

/** The voice of a text, with the place of each sentence. A sentence can be in the two lists. */
export type VoiceReport = {
    /** The count of the sentences. */
    readonly sentences : number;
    /** Each sentence in the passive voice, in the order of the text. */
    readonly passive : readonly VoicePlace[];
    /** Each sentence with a form of "to be", in the order of the text. */
    readonly toBe : readonly VoicePlace[];
};

export type VoiceOptions = {
    /** The linter that divides the text into sentences. The default has no project words, and it reads no TypeScript. */
    readonly linter? : ProseLinter | undefined;
    /** The path of the text. It gives only the kind of the text. The default is a Markdown text. */
    readonly path? : string | undefined;
};

/** The voice of a text, with only the sentences. A sentence can be in the two lists. */
export type TextVoice = {
    /** The count of the sentences. */
    readonly sentences : number;
    /** Each sentence in the passive voice, in the order of the text. */
    readonly passive : readonly string[];
    /** Each sentence with a form of "to be", in the order of the text. */
    readonly toBe : readonly string[];
};

/** The path of a text with no path. */
const PLAIN = "text.md";

/** The most words of a label. */
const LABEL_WORDS = 3;

/** The end of a sentence, with the quote marks and the brackets after it. */
const END_MARK = /[.!?…]["'”’)\]]*$/;

let defaultLinter : ProseLinter | undefined;

/** True when the line of the unit starts with ">", the mark of a block quote. In JSX, that character ends a tag. */
function isQuote(text : string, unit : ProseUnit) : boolean {
    if (unit.origin.source === "jsx") return false;
    const before = text.slice(text.lastIndexOf("\n", unit.start - 1) + 1, unit.start);
    return (unit.origin.source === "tsdoc" ? before.replace(/^\s*(?:\/\*\*|\*)/, "") : before).trimStart().startsWith(">");
}

/** The words of a sentence on one line. A line of a doc comment starts with "*", which is not a word of the writer. */
function oneLine(source : string, unit : ProseUnit) : string {
    const words = unit.origin.source === "tsdoc" ? source.replace(/\n[ \t]*\*/g, " ") : source;
    return words.replace(/\s+/g, " ").trim();
}

/**
 * This function finds the passive sentences of a text and the sentences with a form of "to be". Each one has its place and
 * its words. The function reads no file and changes nothing.
 *
 * @param text - The text. For a page of HTML, give its words, with an empty line after each block.
 */
export function findVoice(text : string, options : VoiceOptions = {}) : VoiceReport {
    const linter = options.linter ?? (defaultLinter ??= new ProseLinter(baseConfig()));
    const path = options.path ?? PLAIN;
    const lines = new LineIndex(text);
    const passive : VoicePlace[] = [];
    const toBe : VoicePlace[] = [];
    let sentences = 0;
    // The engine reads a changeset with the added hash of a changelog. These are not words of the writer.
    for (const unit of linter.units(text, isChangesetPath(path) ? PLAIN : path)) {
        if (isQuote(text, unit)) continue;
        for (const sentence of unit.sentences) {
            const words = oneLine(text.slice(sentence.start, sentence.end), unit);
            const passives = findPassives(sentence.tokens).filter(showsAction).map((one) => surface(sentence.tokens, one.start, one.participle + 1));
            const forms = sentence.tokens.filter((token) => isWord(token) && BE_FORMS.has(token.lower)).map((token) => token.text);
            const start = lines.position(sentence.start);
            const end = lines.position(sentence.end);
            const place = { text : words, line : start.line, column : start.column, endLine : end.line, endColumn : end.column };
            if (passives.length > 0) passive.push({ ...place, words : passives });
            if (forms.length > 0) toBe.push({ ...place, words : forms });
            if (passives.length > 0 || forms.length > 0 || sentence.words > LABEL_WORDS || END_MARK.test(words)) sentences++;
        }
    }
    return { sentences, passive, toBe };
}

/**
 * This function gives the voice of a Markdown text with no places. `findVoice` gives the same sentences with their places.
 *
 * @param text - The Markdown text. For a page of HTML, give its words, with an empty line after each block.
 * @param linter - The linter that divides the text into sentences. The default has no project words.
 */
export function textVoice(text : string, linter? : ProseLinter) : TextVoice {
    const { sentences, passive, toBe } = findVoice(text, { linter });
    return { sentences, passive : passive.map((one) => one.text), toBe : toBe.map((one) => one.text) };
}
