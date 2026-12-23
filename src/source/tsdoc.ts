/**
 * Prose extraction from the doc comments (`/** ... *\/`) of TypeScript and
 * JavaScript files.
 *
 * A parser finds the comments of the file (refer to `parse.ts`). Thus, text
 * in strings, template literals, regular expressions and JSX does not become
 * a comment.
 */

import type { BlockOrigin, ExtractedBlock, TsdocSection } from "../units.js";
import { parseBlocks, parseDirective } from "./blocks.js";
import { sliceLine, splitLines, type Line } from "./lines.js";
import type { Extraction } from "./markdown.js";
import { parseCode, type CommentRange, type ParsedCode } from "./parse.js";
import { SuppressionCollector } from "./suppressions.js";

/** Tags whose content is not prose: code, values, names and other data. */
const SKIPPED_TAGS = new Set([
    "example", "default", "defaultvalue", "since", "version", "author", "license", "module", "category",
    "group", "file", "fileoverview", "overview", "typedef", "type", "callback", "enum", "class", "constructor",
    "extends", "augments", "implements", "satisfies", "overload", "import", "link", "linkcode", "linkplain",
    "jsx", "jsxfrag", "jsximportsource", "jsxruntime", "ts-check", "ts-nocheck", "ts-ignore", "ts-expect-error",
    "vitest-environment", "jest-environment", "eslint-disable", "copyright", "summary-only",
]);

/** Tags whose content is the same type of text as the summary. */
const REMARKS_TAGS = new Set(["remarks", "privateremarks", "description", "summary", "classdesc"]);

/** Tags that have a name before their text: `@param name - text`. */
const NAMED_TAGS = new Set(["param", "typeparam", "template", "property", "prop", "arg", "argument"]);

/** Tags that can have a type before their text: `@throws {Error} text`. */
const TYPED_TAGS = new Set(["returns", "return", "throws", "exception", "yields", "yield"]);

const TAG_LINE = /^[ \t]*@([A-Za-z][\w-]*)(?=[\s{]|$)/;

/**
 * This function removes the comment syntax from the lines of a doc comment:
 *
 * - `/**` on the first line
 * - `*\/` on the last line
 * - The `*` and one space at the start of the other lines.
 */
export function docCommentLines(text : string, comment : CommentRange) : Line[] {
    const inner = text.slice(comment.pos + 3, Math.max(comment.pos + 3, comment.end - 2));
    return splitLines(inner, comment.pos + 3).map((line, index) => {
        if (index === 0) return line;
        const prefix = /^[ \t]*\*(?!\/)[ \t]?/.exec(line.text);
        if (prefix) return sliceLine(line, prefix[0].length);
        return sliceLine(line, line.text.length - line.text.trimStart().length);
    });
}

type Section = {
    readonly section : TsdocSection;
    readonly tag : string | null;
    readonly lines : Line[];
};

/** This function removes the tag, and the type and the name after the tag, from the first line of a block tag. */
function tagContent(line : Line, tag : string, tagEnd : number) : Line {
    const rest = sliceLine(line, tagEnd);
    const lower = tag.toLowerCase();
    let prefix : RegExp;
    if (NAMED_TAGS.has(lower)) prefix = /^\s*(?:\{[^}]*\}\s*)?(?:\[[^\]]*\]|[\w$.]+)?\s*(?:-\s+|-$)?/;
    else if (TYPED_TAGS.has(lower)) prefix = /^\s*(?:\{[^}]*\}\s*)?(?:-\s+)?/;
    else prefix = /^\s*(?:-\s+)?/;
    return sliceLine(rest, prefix.exec(rest.text)![0].length);
}

/** This function divides the lines of a doc comment into the summary and the block tag sections. */
export function splitSections(lines : readonly Line[]) : Section[] {
    const sections : Section[] = [];
    let current : Section | null = { section : "summary", tag : null, lines : [] };
    let fence : string | null = null;
    for (const line of lines) {
        const fenceMatch = /^[ \t]*(`{3,}|~{3,})/.exec(line.text);
        if (fence !== null) {
            if (fenceMatch && fenceMatch[1]![0] === fence[0] && fenceMatch[1]!.length >= fence.length) fence = null;
            current?.lines.push(line);
            continue;
        }
        if (fenceMatch) fence = fenceMatch[1]!;
        const tag = fence === null ? TAG_LINE.exec(line.text) : null;
        if (tag === null) {
            current?.lines.push(line);
            continue;
        }
        if (current !== null) sections.push(current);
        const name = tag[1]!;
        const lower = name.toLowerCase();
        if (SKIPPED_TAGS.has(lower)) {
            current = null;
            continue;
        }
        current = {
            section : REMARKS_TAGS.has(lower) ? "remarks" : "tag",
            tag : name,
            lines : [tagContent(line, name, tag[0].length)],
        };
    }
    if (current !== null) sections.push(current);
    return sections.filter((section) => section.lines.length > 0);
}

/** This function extracts the prose blocks of the doc comments of a file, and the suppressions. */
export function extractTsdoc(text : string, fileName : string, code : ParsedCode = parseCode(text, fileName)) : Extraction {
    const collector = new SuppressionCollector();
    const blocks : ExtractedBlock[] = [];
    for (const comment of code.comments) {
        if (comment.kind !== "doc") {
            const body = comment.kind === "line" ? text.slice(comment.pos + 2, comment.end) : text.slice(comment.pos + 2, comment.end - 2);
            const directive = parseDirective(body, comment.pos);
            if (directive !== null) collector.directive(directive);
            continue;
        }
        collector.block(comment.pos, comment.end);
        for (const section of splitSections(docCommentLines(text, comment))) {
            const origin : BlockOrigin = { source : "tsdoc", tsdocSection : section.section, tsdocTag : section.tag };
            let lead = section.section === "summary";
            for (const block of parseBlocks(section.lines, { mdx : false })) {
                if (block.kind === "directive") {
                    collector.directive(block);
                    continue;
                }
                blocks.push({ block, origin : lead ? { ...origin, tsdocLead : true } : origin });
                lead = false;
            }
        }
    }
    return { blocks, suppressions : collector.finish(text.length) };
}
