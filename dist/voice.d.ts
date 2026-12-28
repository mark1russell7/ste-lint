/**
 * The voice of a text: the sentences in the passive voice, and the sentences
 * with a form of "to be". The rule `passive-instruction` examines only
 * instructions. This module examines each sentence, so a tool can give a
 * writer the share of the active sentences.
 *
 * - The passive is the one that `findPassives` finds, so a heuristic of the rule is also a heuristic here. It does not
 *   find "was not yet merged". It leaves out a condition ("if the file is deleted"), because that shows a state. Such a
 *   sentence has a form of "to be", so the second list has it.
 * - Code, quoted text and a block quote do not count: they are not the words of the writer.
 * - A short text with no end mark ("Next step", a table cell) is a label and not a sentence.
 */
import { ProseLinter } from "./engine.js";
/** The voice of a text. A sentence can be in the two lists. */
export type TextVoice = {
    /** The count of the sentences. */
    readonly sentences: number;
    /** Each sentence in the passive voice, in the order of the text. */
    readonly passive: readonly string[];
    /** Each sentence with a form of "to be", in the order of the text. */
    readonly toBe: readonly string[];
};
/**
 * This function gives the voice of a Markdown text. It reads no file and changes nothing.
 *
 * @param text - The Markdown text. For a page of HTML, give its words, with an empty line after each block.
 * @param linter - The linter that divides the text into sentences. The default has no project words.
 */
export declare function textVoice(text: string, linter?: ProseLinter): TextVoice;
//# sourceMappingURL=voice.d.ts.map