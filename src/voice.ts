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

import { baseConfig } from "./config-core.js";
import { ProseLinter } from "./engine.js";
import { findPassives } from "./text/grammar.js";
import { isWord, type Token } from "./text/tokens.js";
import { BE_FORMS } from "./text/words.js";

/** The voice of a text. A sentence can be in the two lists. */
export type TextVoice = {
    /** The count of the sentences. */
    readonly sentences : number;
    /** Each sentence in the passive voice, in the order of the text. */
    readonly passive : readonly string[];
    /** Each sentence with a form of "to be", in the order of the text. */
    readonly toBe : readonly string[];
};

/** The forms of "to be". The grammar rules do not use the last two. */
const TO_BE : ReadonlySet<string> = new Set([...BE_FORMS, "ain't", "where's"]);

/** The most words of a label. */
const LABEL_WORDS = 3;

/** The end of a sentence, with the quote marks and the brackets after it. */
const END_MARK = /[.!?…]["'”’)\]]*$/;

let defaultLinter : ProseLinter | undefined;

/** True when the sentence has a passive. An obligation ("must be set") counts also in a condition, as in the rule. */
function isPassive(tokens : readonly Token[]) : boolean {
    return findPassives(tokens).some((passive) => passive.obligation || !passive.inCondition);
}

/** True when the line of `start` starts with ">", the mark of a block quote. */
function isQuote(text : string, start : number) : boolean {
    return text.slice(text.lastIndexOf("\n", start - 1) + 1, start).trimStart().startsWith(">");
}

/**
 * This function gives the voice of a Markdown text. It reads no file and changes nothing.
 *
 * @param text - The Markdown text. For a page of HTML, give its words, with an empty line after each block.
 * @param linter - The linter that divides the text into sentences. The default has no project words.
 */
export function textVoice(text : string, linter? : ProseLinter) : TextVoice {
    const reader = linter ?? (defaultLinter ??= new ProseLinter(baseConfig()));
    const passive : string[] = [];
    const toBe : string[] = [];
    let sentences = 0;
    for (const unit of reader.units(text, "text.md")) {
        if (isQuote(text, unit.start)) continue;
        for (const sentence of unit.sentences) {
            const words = text.slice(sentence.start, sentence.end).replace(/\s+/g, " ").trim();
            const inPassive = isPassive(sentence.tokens);
            const hasToBe = sentence.tokens.some((token) => isWord(token) && TO_BE.has(token.lower));
            if (inPassive) passive.push(words);
            if (hasToBe) toBe.push(words);
            if (inPassive || hasToBe || sentence.words > LABEL_WORDS || END_MARK.test(words)) sentences++;
        }
    }
    return { sentences, passive, toBe };
}
