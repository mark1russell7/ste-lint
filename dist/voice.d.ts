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
import { ProseLinter } from "./engine.js";
/** One sentence of a voice, with its place. Lines and columns start at 1. The end is the place after the last character. */
export type VoicePlace = {
    /** The sentence on one line, with one space between two words. */
    readonly text: string;
    readonly line: number;
    readonly column: number;
    readonly endLine: number;
    readonly endColumn: number;
    /** The words that put the sentence on the list: each passive ("was deleted") or each form of "to be" ("was"). */
    readonly words: readonly string[];
};
/** The voice of a text, with the place of each sentence. A sentence can be in the two lists. */
export type VoiceReport = {
    /** The count of the sentences. */
    readonly sentences: number;
    /** Each sentence in the passive voice, in the order of the text. */
    readonly passive: readonly VoicePlace[];
    /** Each sentence with a form of "to be", in the order of the text. */
    readonly toBe: readonly VoicePlace[];
};
export type VoiceOptions = {
    /** The linter that divides the text into sentences. The default has no project words, and it reads no TypeScript. */
    readonly linter?: ProseLinter | undefined;
    /** The path of the text. It gives only the kind of the text. The default is a Markdown text. */
    readonly path?: string | undefined;
};
/** The voice of a text, with only the sentences. A sentence can be in the two lists. */
export type TextVoice = {
    /** The count of the sentences. */
    readonly sentences: number;
    /** Each sentence in the passive voice, in the order of the text. */
    readonly passive: readonly string[];
    /** Each sentence with a form of "to be", in the order of the text. */
    readonly toBe: readonly string[];
};
/**
 * This function finds the passive sentences of a text and the sentences with a form of "to be". Each one has its place and
 * its words. The function reads no file and changes nothing.
 *
 * @param text - The text. For a page of HTML, give its words, with an empty line after each block.
 */
export declare function findVoice(text: string, options?: VoiceOptions): VoiceReport;
/**
 * This function gives the voice of a Markdown text with no places. `findVoice` gives the same sentences with their places.
 *
 * @param text - The Markdown text. For a page of HTML, give its words, with an empty line after each block.
 * @param linter - The linter that divides the text into sentences. The default has no project words.
 */
export declare function textVoice(text: string, linter?: ProseLinter): TextVoice;
//# sourceMappingURL=voice.d.ts.map