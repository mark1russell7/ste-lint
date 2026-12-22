/**
 * Prose extraction from Markdown and MDX files.
 */

import type { ExtractedBlock } from "../units.js";
import { parseBlocks, type ProseBlock } from "./blocks.js";
import { changelogEntry } from "./changeset.js";
import { splitLines, type Line } from "./lines.js";
import { SuppressionCollector, type Suppression } from "./suppressions.js";

export type Extraction = {
    readonly blocks : readonly ExtractedBlock[];
    readonly suppressions : readonly Suppression[];
    /** The syntax error that hid a part of the text from the linter, for example the JSX text. */
    readonly syntaxError? : string;
    /**
     * The file offset where the text of the file starts, when the blocks have
     * added text before it. A finding does not start before this offset.
     */
    readonly textStart? : number;
};

/** This function removes YAML (`---`) or TOML (`+++`) front matter at the start of the file. */
export function stripFrontMatter(lines : readonly Line[]) : readonly Line[] {
    const first = lines[0]?.text.trimEnd();
    if (first !== "---" && first !== "+++") return lines;
    for (let i = 1; i < lines.length; i++) {
        const text = lines[i]!.text.trimEnd();
        if (text === first || (first === "---" && text === "...")) return lines.slice(i + 1);
    }
    return lines;
}

/** The file offsets of the first and the last character of a block. */
export function blockRange(block : ProseBlock) : { start : number; end : number } {
    const first = block.lines[0]!;
    const last = block.lines[block.lines.length - 1]!;
    return { start : first.offset, end : last.offset + last.text.length };
}

export type MarkdownOptions = {
    readonly mdx : boolean;
    /** True for a changeset. The function then reads the text as the list item that a changelog shows. */
    readonly changeset? : boolean;
};

/** This function extracts the prose blocks and the suppressions of a Markdown or MDX file. */
export function extractMarkdown(text : string, options : MarkdownOptions) : Extraction {
    const all = splitLines(text);
    const body = stripFrontMatter(all);
    const entry = options.changeset === true ? changelogEntry(all, body) : null;
    const lines = entry?.lines ?? body;
    const collector = new SuppressionCollector();
    const blocks : ExtractedBlock[] = [];
    const origin = { source : options.mdx ? "mdx" as const : "markdown" as const, tsdocSection : null, tsdocTag : null };
    for (const block of parseBlocks(lines, options)) {
        if (block.kind === "directive") {
            collector.directive(block);
            continue;
        }
        const range = blockRange(block);
        collector.block(range.start, range.end);
        blocks.push({ block, origin });
    }
    const suppressions = collector.finish(text.length);
    return entry === null ? { blocks, suppressions } : { blocks, suppressions, textStart : entry.textStart };
}
