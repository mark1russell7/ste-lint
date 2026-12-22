/**
 * Prose extraction from the JSX of TSX and JSX files: the text that a user
 * interface shows.
 *
 * An element with text children is one block. Inline elements (`strong`,
 * `a`, `code` and the other elements in `INLINE_ELEMENTS`) and `{...}`
 * expressions stay in the text of their parent. A code element and an
 * expression become one placeholder, which counts as one word. An element
 * with other children gives one block for each run of its text between
 * those children. The JSX inside an expression gives its own blocks.
 *
 * The values of the attributes in `TEXT_ATTRIBUTES` (for example `title`
 * and `aria-label`) are blocks too, when they are string literals.
 */

import type { JSXElement, JSXFragment, JSXOpeningElement, Node } from "@babel/types";
import type { ExtractedBlock, BlockOrigin } from "../units.js";
import type { ProseBlock } from "./blocks.js";
import { splitLines, type Line } from "./lines.js";
import type { Extraction } from "./markdown.js";
import { parseCode, type ParsedCode } from "./parse.js";

/** Elements whose text stays in the text of the parent element. */
const INLINE_ELEMENTS = new Set([
    "a", "abbr", "b", "bdi", "bdo", "br", "cite", "code", "data", "dfn", "em", "i", "kbd", "mark", "q", "s",
    "samp", "small", "span", "strong", "sub", "sup", "time", "u", "var", "wbr", "Link", "NavLink",
]);

/** Inline elements whose content is code: each one is one placeholder. */
const CODE_ELEMENTS = new Set(["code", "kbd", "samp", "var"]);

/** Elements whose text is a heading. */
const HEADING_ELEMENTS = new Set(["h1", "h2", "h3", "h4", "h5", "h6"]);

/** Elements whose text is a label or a short fragment, not a sentence. The word rules apply, the sentence rules do not. */
const FRAGMENT_ELEMENTS = new Set(["button", "label", "legend", "option", "th", "td", "dt", "summary", "caption", "title"]);

/** Attributes whose string value is text that a reader sees or hears. */
const TEXT_ATTRIBUTES = new Set(["title", "aria-label", "aria-description", "alt", "placeholder", "label", "caption", "description", "summary"]);

const ORIGIN : BlockOrigin = { source : "jsx", tsdocSection : null, tsdocTag : null };

type JsxChild = JSXElement["children"][number];

/** The properties of a node that hold no child nodes of the syntax tree. */
const NOT_CHILDREN = new Set(["type", "start", "end", "loc", "range", "extra"]);

function isNode(value : unknown) : value is Node {
    return typeof value === "object" && value !== null && typeof (value as { type? : unknown }).type === "string";
}

/** This function gives each child node to `visit`. */
function forEachChild(node : Node, visit : (child : Node) => void) : void {
    for (const [key, value] of Object.entries(node)) {
        if (NOT_CHILDREN.has(key)) continue;
        for (const child of Array.isArray(value) ? value : [value]) {
            if (isNode(child)) visit(child);
        }
    }
}

function kindOf(name : string) : { kind : ProseBlock["kind"]; depth : number } {
    if (HEADING_ELEMENTS.has(name)) return { kind : "heading", depth : Number(name.slice(1)) };
    if (FRAGMENT_ELEMENTS.has(name)) return { kind : "table-cell", depth : 0 };
    return { kind : "paragraph", depth : 0 };
}

/**
 * This function extracts the text blocks of the JSX of a file. A file with a
 * syntax error has no syntax tree, and thus it gives no blocks.
 */
export function extractJsxText(text : string, fileName : string, code : ParsedCode = parseCode(text, fileName)) : Extraction {
    const blocks : ExtractedBlock[] = [];

    const push = (kind : ProseBlock["kind"], lines : readonly Line[], depth : number) : void => {
        blocks.push({ block : { kind, lines, list : null, quote : false, headingDepth : depth, tableHeader : false }, origin : ORIGIN });
    };

    const sourceOf = (node : Node) : string => text.slice(node.start!, node.end!);
    const tagName = (element : JSXElement) : string => sourceOf(element.openingElement.name);

    /** A child whose text stays in the text of its parent. */
    const isInline = (child : JsxChild) : boolean => {
        if (child.type === "JSXElement") return INLINE_ELEMENTS.has(tagName(child));
        return child.type !== "JSXFragment";
    };

    /** The lines of one inline child. The JSX inside an expression goes to `visit`. */
    const linesOf = (child : JsxChild) : { lines : Line[]; words : boolean } => {
        if (child.type === "JSXText") {
            const raw = sourceOf(child);
            return { lines : splitLines(raw, child.start!), words : /\p{L}/u.test(raw) };
        }
        if (child.type === "JSXExpressionContainer" || child.type === "JSXSpreadChild") {
            // Only a comment, or nothing, is between the braces.
            if (child.expression.type === "JSXEmptyExpression") return { lines : [], words : false };
            visit(child.expression);
            return { lines : [{ text : "{x}", offset : child.start! }], words : false };
        }
        if (child.type === "JSXElement") {
            const name = tagName(child);
            if (child.openingElement.selfClosing || name === "br") return { lines : [], words : false };
            if (CODE_ELEMENTS.has(name)) return { lines : [{ text : "`x`", offset : child.start! }], words : false };
            visitAttributes(child.openingElement);
            const parts = child.children.map(linesOf);
            return { lines : parts.flatMap(part => part.lines), words : parts.some(part => part.words) };
        }
        return { lines : [], words : false };
    };

    const addRun = (children : readonly JsxChild[], kind : ProseBlock["kind"], depth : number) : void => {
        const parts = children.map(linesOf);
        if (parts.some(part => part.words)) push(kind, parts.flatMap(part => part.lines), depth);
    };

    const visitChildren = (parent : JSXElement | JSXFragment, name : string) : void => {
        const { kind, depth } = kindOf(name);
        let run : JsxChild[] = [];
        for (const child of parent.children) {
            if (isInline(child)) {
                run.push(child);
                continue;
            }
            addRun(run, kind, depth);
            run = [];
            visit(child);
        }
        addRun(run, kind, depth);
    };

    function visitAttributes(element : JSXOpeningElement) : void {
        for (const attribute of element.attributes) {
            if (attribute.type !== "JSXAttribute" || !attribute.value) continue;
            const value = attribute.value;
            if (value.type !== "StringLiteral") {
                visit(value);
                continue;
            }
            if (!TEXT_ATTRIBUTES.has(sourceOf(attribute.name))) continue;
            // The source text between the quotes, so that the offsets agree with the file
            const shown = text.slice(value.start! + 1, value.end! - 1);
            if (/\p{L}/u.test(shown)) push("table-cell", [{ text : shown, offset : value.start! + 1 }], 0);
        }
    }

    function visit(node : Node) : void {
        if (node.type === "JSXElement") {
            visitAttributes(node.openingElement);
            visitChildren(node, tagName(node));
            return;
        }
        if (node.type === "JSXFragment") {
            visitChildren(node, "fragment");
            return;
        }
        forEachChild(node, visit);
    }

    if (code.program !== null) visit(code.program);
    return { blocks, suppressions : [] };
}
