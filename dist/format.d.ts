import { type Finding, type RuleId } from "./types.js";
import type { VoiceReport } from "./voice.js";
export type RuleCount = {
    readonly errors: number;
    readonly warnings: number;
};
export type Summary = {
    /** The number of files that the linter examined. */
    readonly files: number;
    readonly filesWithFindings: number;
    readonly errors: number;
    readonly warnings: number;
    /** The counts of each rule that has findings, in the order of the rule list. */
    readonly byRule: Readonly<Partial<Record<RuleId, RuleCount>>>;
};
/** This function counts the findings, by severity and by rule. */
export declare function summarize(findings: readonly Finding[], files: number): Summary;
/** The findings as text: one group for each file, then a summary and the counts by rule. */
export declare function formatText(findings: readonly Finding[], summary: Summary): string;
/** The findings and the summary as JSON. */
export declare function formatJson(findings: readonly Finding[], summary: Summary): string;
/** The voice of one file. */
export type FileVoice = VoiceReport & {
    readonly file: string;
};
/** The voice of the files as text: the places in each file, then the counts and the shares. */
export declare function formatVoiceText(voices: readonly FileVoice[]): string;
/** The voice of the files and the counts as JSON. */
export declare function formatVoiceJson(voices: readonly FileVoice[]): string;
//# sourceMappingURL=format.d.ts.map