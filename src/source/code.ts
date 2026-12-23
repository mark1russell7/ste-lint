/**
 * The prose of a TypeScript or JavaScript file: the doc comments, and the
 * text that the JSX of a TSX or JSX file shows. This module needs a parser
 * (refer to `parse.ts`), but no file system. A browser can use it.
 */

import { extractJsxText } from "./jsx.js";
import type { Extraction } from "./markdown.js";
import { parseCode } from "./parse.js";
import { extractTsdoc } from "./tsdoc.js";

/** This function extracts the prose of the source text of a TypeScript or JavaScript file. `path` gives the kind of file. */
export function extractCode(text : string, path : string) : Extraction {
    const code = parseCode(text, path);
    const comments = extractTsdoc(text, path, code);
    if (!/\.[jt]sx$/i.test(path)) return comments;
    // Without a syntax tree, the text of the JSX is not known. The caller must know that the linter did not examine it.
    if (code.syntaxError !== null) return { ...comments, syntaxError : code.syntaxError };
    // The text that the user interface shows
    return { blocks : [...comments.blocks, ...extractJsxText(text, path, code).blocks], suppressions : comments.suppressions };
}
