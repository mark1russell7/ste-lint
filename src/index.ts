/**
 * `@mark1russell7/ste-lint`: a linter for prose in Markdown, MDX and TypeScript doc
 * comments. It is an automated approximation of the writing rules of
 * ASD-STE100 Simplified Technical English. It does not certify that a text
 * obeys the standard.
 */

export {
    baseConfig,
    CONFIG_FILE_NAME,
    ConfigError,
    DEFAULT_IGNORE,
    DEFAULT_INCLUDE,
    DEFAULT_LIMITS,
    DICTIONARY_ENV,
    findConfigFile,
    loadConfig,
    mergeWordList,
    resolveConfig,
    validateConfig,
    type BaseConfigOptions,
    type Limits,
    type LimitsConfig,
    type ResolvedConfig,
    type SteConfigFile,
    type WordListEntryConfig,
} from "./config.js";
export { Dictionary, DICTIONARY_FORMAT, DictionaryError, loadDictionary, parseDictionary, type DictionaryEntry, type DictionaryLookup } from "./dictionary.js";
export { RULE_WARN_DAYS } from "./fails-from.js";
export { formatJson, formatText, summarize, type RuleCount, type Summary } from "./format.js";
export { buildLexicon, type Lexicon } from "./lexicon.js";
export { ProseLinter, type CodeExtractor, type ProseLinterOptions } from "./engine.js";
export { fileKind, Linter, lintText, type FileKind } from "./lint.js";
export { extractCode } from "./source/code.js";
export { getRule, RULES, type Rule } from "./rules/index.js";
export { parseArgs, runCli, USAGE, type CliIo, type CliOptions } from "./run-cli.js";
export { isRuleId, RULE_IDS, type Finding, type RuleId, type RuleSetting, type Severity } from "./types.js";
export { findVoice, textVoice, type TextVoice, type VoiceOptions, type VoicePlace, type VoiceReport } from "./voice.js";
export { DEFAULT_WORD_LIST, type WordListEntry } from "./word-list.js";
