/**
 * The parse of a TypeScript or JavaScript file. The other modules of the
 * extraction use only the result, so they do not depend on the parser.
 *
 * The parser is `@babel/parser`. It is synchronous plain JavaScript, so a
 * browser can use it, and it needs no process of a native compiler. It stops
 * at a syntax error. Then the tokenizer `js-tokens`, which accepts each text,
 * finds the comments, and the file has no syntax tree.
 */

import { parse, type ParserPlugin } from "@babel/parser";
import type { Program } from "@babel/types";
import jsTokens from "js-tokens";

export type CommentKind = "line" | "block" | "doc";

export type CommentRange = {
    readonly kind : CommentKind;
    /** The file offset of the first `/`. */
    readonly pos : number;
    /** The file offset after the comment. */
    readonly end : number;
};

export type ParsedCode = {
    /** All comments of the file, in file order. */
    readonly comments : readonly CommentRange[];
    /** The syntax tree, or null when the file has a syntax error. */
    readonly program : Program | null;
    /** The message of the syntax error, or null. */
    readonly syntaxError : string | null;
};

/** The syntax of a file, from its extension. A `.ts` file has no JSX, because `<T>value` is a type assertion there. */
function syntaxOf(fileName : string) : { readonly typescript : boolean; readonly jsx : boolean } {
    const lower = fileName.toLowerCase();
    if (lower.endsWith(".tsx")) return { typescript : true, jsx : true };
    if (/\.(?:jsx|[mc]?js)$/.test(lower)) return { typescript : false, jsx : true };
    return { typescript : true, jsx : false };
}

function commentRange(text : string, pos : number, end : number) : CommentRange {
    if (text.startsWith("//", pos)) return { kind : "line", pos, end };
    const isDoc = text.startsWith("/**", pos) && !text.startsWith("/**/", pos);
    return { kind : isDoc ? "doc" : "block", pos, end };
}

/** This function finds the comments of a file with a syntax error. The tokenizer reads each text to its end. */
function tokenComments(text : string, jsx : boolean) : CommentRange[] {
    const comments : CommentRange[] = [];
    let pos = 0;
    for (const token of jsx ? jsTokens(text, { jsx : true }) : jsTokens(text)) {
        const end = pos + token.value.length;
        if (token.type === "SingleLineComment" || token.type === "MultiLineComment") comments.push(commentRange(text, pos, end));
        pos = end;
    }
    return comments;
}

/**
 * The two syntaxes of decorators. The legacy syntax has the decorators of
 * parameters, and the standard syntax has a decorator after `export`. No file
 * can use both, and TypeScript reads the two.
 */
const DECORATORS : readonly ParserPlugin[] = ["decorators-legacy", "decorators"];

/** This function parses the text with the plugins. It throws a `SyntaxError` for a text that the parser cannot read. */
function parseWith(text : string, plugins : ParserPlugin[]) : ParsedCode {
    const file = parse(text, {
        sourceType : "unambiguous",
        // An error of the meaning, for example a name with two declarations, does not stop the parse.
        errorRecovery : true,
        allowAwaitOutsideFunction : true,
        allowImportExportEverywhere : true,
        allowReturnOutsideFunction : true,
        allowSuperOutsideMethod : true,
        allowUndeclaredExports : true,
        attachComment : false,
        plugins,
    });
    const comments = (file.comments ?? [])
        // A script can have an HTML comment (`<!--`). It is not a doc comment, and it holds no directive.
        .filter((comment) => text[comment.start!] === "/")
        .map((comment) => commentRange(text, comment.start!, comment.end!));
    return { comments, program : file.program, syntaxError : null };
}

/** This function parses the source text of a file. It does not throw on a syntax error. */
export function parseCode(text : string, fileName : string) : ParsedCode {
    const { typescript, jsx } = syntaxOf(fileName);
    const plugins : ParserPlugin[] = ["decoratorAutoAccessors", "explicitResourceManagement"];
    if (typescript) plugins.push("typescript");
    if (jsx) plugins.push("jsx");
    let syntaxError : string | null = null;
    for (const decorators of DECORATORS) {
        try {
            return parseWith(text, [decorators, ...plugins]);
        } catch (error) {
            if (!(error instanceof SyntaxError)) throw error;
            syntaxError ??= error.message;
        }
    }
    return { comments : tokenComments(text, jsx), program : null, syntaxError };
}
