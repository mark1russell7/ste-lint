/**
 * The changesets of the tool Changesets (`.changeset/*.md`). At a release, each
 * changeset becomes one list item of a changelog, with a commit hash before it.
 */

import { isBlank, type Line } from "./lines.js";

/** The text that the default changelog format puts before a changeset: a bullet and the 7 characters of a commit hash. */
const ENTRY_PREFIX = "- 0123abc: ";

/** The indentation of each later line of a changelog entry. */
const ENTRY_INDENT = "  ";

/** True when `path` is a Markdown file directly in a `.changeset` folder, and not its `README.md`. */
export function isChangesetPath(path : string) : boolean {
    const name = /(?:^|[\\/])\.changeset[\\/]([^\\/]+\.md)$/i.exec(path)?.[1];
    return name !== undefined && name.toLowerCase() !== "readme.md";
}

/** The lines of a changelog entry, and the file offset of the first character that is from the changeset. */
export type ChangelogEntry = {
    readonly lines : readonly Line[];
    readonly textStart : number;
};

/**
 * This function gives the lines that a changeset becomes in a changelog. The
 * offset of each line moves back by the added text, so each character of the
 * changeset keeps its offset in the file. The function gives null when no
 * changelog gets the text: the front matter names no package, or there is no
 * text. `lines` has all the lines of the file, and `body` has the lines after
 * the front matter.
 */
export function changelogEntry(lines : readonly Line[], body : readonly Line[]) : ChangelogEntry | null {
    const packages = lines.slice(1, Math.max(lines.length - body.length - 1, 1));
    if (packages.every((line) => isBlank(line.text))) return null;
    const firstIndex = body.findIndex((line) => !isBlank(line.text));
    if (firstIndex === -1) return null;
    const first = body[firstIndex]!;
    const text = first.text.trimStart();
    const textStart = first.offset + first.text.length - text.length;
    return {
        lines : [
            { text : ENTRY_PREFIX + text, offset : textStart - ENTRY_PREFIX.length },
            ...body.slice(firstIndex + 1).map((line) => ({ text : ENTRY_INDENT + line.text, offset : line.offset - ENTRY_INDENT.length })),
        ],
        textStart,
    };
}
