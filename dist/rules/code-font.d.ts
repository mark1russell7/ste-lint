import { type Token } from "../text/tokens.js";
import { type Rule } from "./rule.js";
/**
 * This function tells if a word is code with no doubt. Such a word is a call with `()`, a snake_case name, a flag, a
 * scoped package or a file name. A camelCase name is code only if it starts with a lowercase letter. The function does
 * not report a word that is possibly prose. Examples are `GitHub`, `I/O`, `and/or`, `v1.2.3` and `HTTP2`.
 */
export declare function isCodeWord(text: string): boolean;
/** This function tells if the token at `index` and the next one are a command, for example "pnpm install". */
export declare function isCommand(tokens: readonly Token[], index: number): boolean;
/**
 * A word of the project glossary is prose, so `technicalNouns`, `properNouns` and `allowedWords` accept a word. A
 * phrase of `technicalNouns` accepts a command.
 */
export declare const codeFont: Rule;
//# sourceMappingURL=code-font.d.ts.map