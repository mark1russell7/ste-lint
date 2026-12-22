/**
 * The changesets of the tool Changesets (`.changeset/*.md`). At a release, each
 * changeset becomes one list item of a changelog, with a commit hash before it.
 */
import { type Line } from "./lines.js";
/** True when `path` is a Markdown file directly in a `.changeset` folder, and not its `README.md`. */
export declare function isChangesetPath(path: string): boolean;
/** The lines of a changelog entry, and the file offset of the first character that is from the changeset. */
export type ChangelogEntry = {
    readonly lines: readonly Line[];
    readonly textStart: number;
};
/**
 * This function gives the lines that a changeset becomes in a changelog. The
 * offset of each line moves back by the added text, so each character of the
 * changeset keeps its offset in the file. The function gives null when no
 * changelog gets the text: the front matter names no package, or there is no
 * text. `lines` has all the lines of the file, and `body` has the lines after
 * the front matter.
 */
export declare function changelogEntry(lines: readonly Line[], body: readonly Line[]): ChangelogEntry | null;
//# sourceMappingURL=changeset.d.ts.map