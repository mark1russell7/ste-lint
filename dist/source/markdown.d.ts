/**
 * Prose extraction from Markdown and MDX files.
 */
import type { ExtractedBlock } from "../units.js";
import { type ProseBlock } from "./blocks.js";
import { type Line } from "./lines.js";
import { type Suppression } from "./suppressions.js";
export type Extraction = {
    readonly blocks: readonly ExtractedBlock[];
    readonly suppressions: readonly Suppression[];
    /** The syntax error that hid a part of the text from the linter, for example the JSX text. */
    readonly syntaxError?: string;
    /**
     * The file offset where the text of the file starts, when the blocks have
     * added text before it. A finding does not start before this offset.
     */
    readonly textStart?: number;
};
/** This function removes YAML (`---`) or TOML (`+++`) front matter at the start of the file. */
export declare function stripFrontMatter(lines: readonly Line[]): readonly Line[];
/** The file offsets of the first and the last character of a block. */
export declare function blockRange(block: ProseBlock): {
    start: number;
    end: number;
};
export type MarkdownOptions = {
    readonly mdx: boolean;
    /** True for a changeset. The function then reads the text as the list item that a changelog shows. */
    readonly changeset?: boolean;
};
/** This function extracts the prose blocks and the suppressions of a Markdown or MDX file. */
export declare function extractMarkdown(text: string, options: MarkdownOptions): Extraction;
//# sourceMappingURL=markdown.d.ts.map