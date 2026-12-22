/**
 * The parse of a TypeScript or JavaScript file. The other modules of the
 * extraction use only the result, so they do not depend on the parser.
 *
 * The parser is `@babel/parser`. It is synchronous plain JavaScript, so a
 * browser can use it, and it needs no process of a native compiler. It stops
 * at a syntax error. Then the tokenizer `js-tokens`, which accepts each text,
 * finds the comments, and the file has no syntax tree.
 */
import type { Program } from "@babel/types";
export type CommentKind = "line" | "block" | "doc";
export type CommentRange = {
    readonly kind: CommentKind;
    /** The file offset of the first `/`. */
    readonly pos: number;
    /** The file offset after the comment. */
    readonly end: number;
};
export type ParsedCode = {
    /** All comments of the file, in file order. */
    readonly comments: readonly CommentRange[];
    /** The syntax tree, or null when the file has a syntax error. */
    readonly program: Program | null;
    /** The message of the syntax error, or null. */
    readonly syntaxError: string | null;
};
/** This function parses the source text of a file. It does not throw on a syntax error. */
export declare function parseCode(text: string, fileName: string): ParsedCode;
//# sourceMappingURL=parse.d.ts.map