/**
 * The warning time of a new rule. A new rule, or a new entry of the default
 * word list, has a day `failsFrom`. Before that day its findings are warnings.
 */

import type { Severity } from "./types.js";

/** The days from the release of a new rule to its day `failsFrom`, at the least. In this time the owners fix the findings. */
export const RULE_WARN_DAYS = 14;

/** The day of `date` in UTC, as `YYYY-MM-DD`. */
export function utcDay(date : Date) : string {
    return date.toISOString().slice(0, 10);
}

/**
 * This function gives the severity of a finding. The setting of the
 * configuration (`override`) wins. Before the day `failsFrom`, the finding is
 * a warning, and the result has that day.
 */
export function settle(input : { readonly override : Severity | null; readonly severity : Severity; readonly failsFrom : string | undefined; readonly today : string }) : { readonly severity : Severity; readonly failsFrom? : string } {
    if (input.override !== null) return { severity : input.override };
    if (input.failsFrom !== undefined && input.today < input.failsFrom) return { severity : "warning", failsFrom : input.failsFrom };
    return { severity : input.severity };
}
