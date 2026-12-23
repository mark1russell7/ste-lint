/**
 * The warning time of a new rule. A new rule, or a new entry of the default
 * word list, has a day `failsFrom`. Before that day its findings are warnings.
 */
import type { Severity } from "./types.js";
/** The days from the release of a new rule to its day `failsFrom`, at the least. In this time the owners fix the findings. */
export declare const RULE_WARN_DAYS = 14;
/** The day of `date` in UTC, as `YYYY-MM-DD`. */
export declare function utcDay(date: Date): string;
/**
 * This function gives the severity of a finding. The setting of the
 * configuration (`override`) wins. Before the day `failsFrom`, the finding is
 * a warning, and the result has that day.
 */
export declare function settle(input: {
    readonly override: Severity | null;
    readonly severity: Severity;
    readonly failsFrom: string | undefined;
    readonly today: string;
}): {
    readonly severity: Severity;
    readonly failsFrom?: string;
};
//# sourceMappingURL=fails-from.d.ts.map