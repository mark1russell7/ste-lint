import { isGlossaryWord } from "../lexicon.js";
import { isWord, type Token } from "../text/tokens.js";
import { forEachToken, surface, tokenRange, type Rule } from "./rule.js";

/** The extensions of the files that a text usually names. */
const EXTENSIONS = "[cm]?[jt]sx?|jsonc?|jsonl|ya?ml|toml|mdx?|css|html|svg|png|sh|ps1|py|go|rs|sql|cue|txt|csv|lock|env|log|tgz|wasm|snap";

/** A file name or a path of a file: `package.json`, `src/index.ts`, `vite.config.ts`. */
const FILE = new RegExp(`^[\\w@.-]+(?:[/\\\\][\\w@.-]+)*\\.(?:${EXTENSIONS})$`, "i");

/** A product name that ends with `.js`: `Node.js`, `Three.js`. It has a capital letter, no folder and no second dot. */
const PRODUCT = /^\p{Lu}[\p{L}\p{N}]*\.js$/u;

/**
 * This function tells if a word is code with no doubt. Such a word is a call with `()`, a snake_case name, a flag, a
 * scoped package or a file name. A camelCase name is code only if it starts with a lowercase letter. The function does
 * not report a word that is possibly prose. Examples are `GitHub`, `I/O`, `and/or`, `v1.2.3` and `HTTP2`.
 */
export function isCodeWord(text : string) : boolean {
    if (PRODUCT.test(text)) return false;
    return text.endsWith("()")
        || /^\w*[\p{L}\p{N}]_+[\p{L}\p{N}]\w*$/u.test(text)
        || /^\p{Ll}[\p{Ll}\p{N}]+\p{Lu}[\p{L}\p{N}]*\p{Ll}[\p{L}\p{N}]*$/u.test(text)
        || /^--[\p{L}\p{N}]/u.test(text)
        || /^@[\w.-]+\/[\w.-]+$/.test(text)
        || FILE.test(text);
}

/**
 * The programs that a text usually names, each with the subcommands that make a command of the two words. A subcommand
 * that is also a usual noun after the program name ("a git commit", "the git log") is not in the list.
 */
const COMMANDS : ReadonlyMap<string, ReadonlySet<string>> = new Map([
    ["pnpm", new Set(["install", "add", "remove", "update", "run", "exec", "dlx", "test", "build", "lint", "publish", "pack", "typecheck"])],
    ["npm", new Set(["install", "ci", "run", "exec", "test", "publish", "pack", "deprecate", "view", "trust"])],
    ["git", new Set(["add", "apply", "blame", "checkout", "fetch", "grep", "init", "merge", "pull", "push", "rebase", "reset", "restore", "stash", "status", "switch"])],
    ["gh", new Set(["api", "auth", "issue", "pr", "release", "repo", "run", "workflow"])],
    ["docker", new Set(["build", "exec", "pull", "push", "run"])],
]);

/** This function tells if the token at `index` and the next one are a command, for example "pnpm install". */
export function isCommand(tokens : readonly Token[], index : number) : boolean {
    const program = tokens[index]!;
    const next = tokens[index + 1];
    if (next === undefined || !isWord(program) || !isWord(next) || !next.spaceBefore) return false;
    return COMMANDS.get(program.text)?.has(next.text) ?? false;
}

/**
 * A word of the project glossary is prose, so `technicalNouns`, `properNouns` and `allowedWords` accept a word. A
 * phrase of `technicalNouns` accepts a command.
 */
export const codeFont : Rule = {
    id : "code-font",
    description : "Find code and file names that are not in code font.",
    ste : "8.6",
    defaultSeverity : "error",
    enabledByDefault : false,
    failsFrom : "2027-01-06",
    scope : "word",
    check(unit, context) {
        forEachToken(unit, (tokens, i) => {
            const token = tokens[i]!;
            if (isCommand(tokens, i) && context.lexicon.technicalNounPhrases.longestMatch(tokens, i) < 2) {
                const text = surface(tokens, i, i + 2);
                context.report({ ...tokenRange(tokens, i, i + 2), message : `Put the command "${text}" in code font: \`${text}\`.` });
                return;
            }
            if (!isWord(token) || !isCodeWord(token.text) || isGlossaryWord(token.lower, context.lexicon)) return;
            context.report({ ...tokenRange(tokens, i, i + 1), message : `Put "${token.text}" in code font: \`${token.text}\`. If it is a name in prose, add it to technicalNouns or properNouns.` });
        });
    },
};
