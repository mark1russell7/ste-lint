# @mark1russell7/ste-lint

`ste-lint` examines the English prose of a project. It finds text that does not obey the writing rules of ASD-STE100 Simplified Technical English (STE), Issue 9. The projects that use it have STE as the style of their README files, their documentation and their TSDoc comments.

Try the linter in your browser at [mark1russell7.github.io/ste-lint](https://mark1russell7.github.io/ste-lint/). Type text, and the page shows each finding. It also has a list of all rules and all entries of the word list, each with a bad and a good example.

> [!NOTE]
> This tool is an automated approximation of the STE writing rules. It does not certify that a text obeys the standard. A text with no findings is not "STE compliant", and a person must examine the text too. This project is not affiliated with ASD, and ASD does not endorse this tool. "ASD-STE100" and "Simplified Technical English" are trademarks of ASD.

## Text that the tool examines

The tool reads these file types:

- **Markdown and MDX files.** The tool examines paragraphs, list items, block quotes, headings and table cells. It ignores front matter, fenced code, indented code, HTML blocks, JSX tags, MDX `import` and `export` lines, MDX expressions and link destinations.
- **TypeScript and JavaScript files.** The tool examines the doc comments (`/** ... */`). A parser reads each file, so comment syntax in a string or in a regular expression is not a comment. The tool ignores the names after `@param` and `@typeParam`, and it ignores `@example` sections. It examines the text of the other tags.
- **TSX and JSX files.** The tool also examines the text that the JSX shows. This text is the text of the elements, and the string values of some attributes, for example `title`, `aria-label` and `alt`. Inline elements, for example `strong` and `a`, stay in the text of their parent. A `code` element and a `{...}` expression each count as one word. The text of headings (`h1` to `h6`), of some short elements (for example `button` and `td`) and of the attributes is a fragment.

When a TSX or JSX file has a syntax error, the tool examines only its doc comments, and it writes a message.

Each code span, `{@link ...}` tag, URL and quoted text counts as one word (STE Rule 8.6). The word rules do not examine the text in them. Thus, put code, file names, commands and quoted words in code font.

Headings and table cells are fragments. They get only the word rules, not the sentence rules or the paragraph rule.

### Changesets

In a changelog, [Changesets](https://github.com/changesets/changesets) puts a commit hash before the text of each changeset. An example is `- 0123abc: The tool is faster.` The hash is one more word of the first sentence. Thus, a changeset with a first sentence of 25 words gives a changelog with a sentence of 26 words.

The tool reads each `.changeset/*.md` file as its line in the changelog, so it finds this problem before the release. To examine the changesets of a project, add `.changeset/*.md` to the `include` patterns. The tool uses the default format of Changesets (`@changesets/cli/changelog`). Other formats can add more words.

## Rules

| ID | Default | STE rule | What the rule finds |
| --- | --- | --- | --- |
| `sentence-length` | error | 5.1, 6.3, 8.4 to 8.7 | An instruction with more than 20 words, or a descriptive sentence with more than 25 words. Text in parentheses counts as one word, and the tool examines it as a separate sentence. |
| `paragraph-length` | warning | 6.6 | A paragraph with more than 6 sentences. |
| `modal-verb` | error | 3.1, 3.4 | The modal verbs `should`, `may`, `might`, `would`, `shall`, `ought to`, `have to` and `need to`. |
| `semicolon` | error | 8.1 | A semicolon in prose. A semicolon in code is not prose. |
| `latin-abbreviation` | error | GR-6 | `e.g.`, `i.e.`, `etc.`, `vs.`, `viz.`, `cf.` and `et al.` |
| `about-quantity` | error | 1.3, 9.2 | The word `about` before a number or a quantity. Write "approximately". |
| `word-list` | per entry | 1.1, 9.1 | A word or a phrase of the project word list. The message gives the word to write. |
| `gendered-pronoun` | error | GR-7 | `he`, `she`, `his`, `her`, `him`, `hers`, `himself` and `herself`. |
| `first-person` | warning | GR-3 | `I`, `me`, `my`, `our` and `us`. The word "we" is correct for the organization that writes the text. |
| `passive-instruction` | warning | 3.6, 5.3 | The passive voice in an instruction, or an obligation in the passive voice (`must be set`). |
| `noun-cluster` | warning | 2.1 | More than 3 known nouns in sequence. |
| `missing-subject` | error | 4.2 | A doc comment sentence without a subject, for example `Returns the value.` |
| `doc-subject` | off (error when on) | 4.2 | A doc comment summary that starts with a verb in the imperative, for example `Subscribe to an event.` A project turns it on in `rules`. |
| `ing-verb` | warning | 3.5 | An `-ing` form that the text uses as a verb. |
| `unknown-word` | warning | 1.1, 1.5, 1.12 | A word that is not in the local dictionary or the project glossary. This rule is active only with a dictionary. |
| `code-font` | off (error when on) | 8.6 | Code that is not in code font: a call with `()`, a snake_case or camelCase name, a flag, a scoped package or a file name. The rule also finds a command of `pnpm`, `npm`, `git`, `gh` or `docker`. A project turns it on in `rules`. |

A new rule, or a new entry of the default word list, has a day `failsFrom`, at least 14 days after its release. Until that day, its findings are warnings that `--max-warnings` does not count. Thus an update of the package does not fail a repository at once. A severity in `ste.config.json` applies at once.

## Installation

Add the package from npm as a development dependency of the root of the repository:

```sh
pnpm add -D @mark1russell7/ste-lint
```

A GitHub specifier (`github:mark1russell7/ste-lint`) also operates. The repository contains the built code in `dist/`, thus the install builds nothing and needs no approval in `pnpm-workspace.yaml`.

Add a script to the root `package.json`, and put a `ste.config.json` at the root (refer to [Configuration](#configuration)):

```json
{
  "scripts": {
    "lint:ste": "ste-lint"
  }
}
```

## Usage

Start the tool from the root of the repository:

```sh
pnpm lint:ste
pnpm lint:ste --format json
pnpm lint:ste --max-warnings 0 README.md "docs/**/*.md"
```

The options:

| Option | Function |
| --- | --- |
| `[patterns...]` | The glob patterns of the files to examine, relative to the working directory or absolute. Without patterns, the tool uses the `include` patterns of the configuration. The `ignore` patterns of the configuration stay relative to its directory. |
| `--format text` | The default output: one group of findings for each file, a summary and the count of findings for each rule. |
| `--format json` | The findings and the summary as JSON. |
| `--max-warnings <n>` | Exit with code 1 when there are more than `n` warnings. |
| `--config <path>` | Use this configuration file. |
| `--voice` | Show the voice of the files, and not the findings of the rules. Refer to [The voice of a text](#the-voice-of-a-text). |
| `--help` | Show the help. |

The exit code is 0 when there are no errors, and not more warnings than the maximum. The exit code is 1 when there are errors or too many warnings. The exit code is 2 for an incorrect command line or configuration, or when no file matches the patterns. It is also 2 when the tool cannot read a file or a directory.

The package also has the bin `ste-lint` (`dist/cli.js`) and a programmatic API. The `Linter` class examines text and files. The `runCli` function does the same work as the command line.

The package has three entries:

| Entry | Contents |
| --- | --- |
| `@mark1russell7/ste-lint` | All of the API: the `Linter` class, `runCli`, `resolveConfig`, `loadDictionary` and the items of the two entries below. |
| `@mark1russell7/ste-lint/core` | The rules with no file system and no parser of code, for a browser: `ProseLinter`, `baseConfig`, `parseDictionary`, `buildLexicon`, `RULES`, the word list, `findVoice` and `textVoice`. |
| `@mark1russell7/ste-lint/code` | `extractCode`, which finds the doc comments and the JSX text of TypeScript code. Give it to `ProseLinter` as the option `extractCode`. It loads the parser `@babel/parser`, and not the TypeScript compiler. |

```ts
import { baseConfig, ProseLinter } from "@mark1russell7/ste-lint/core";
import { extractCode } from "@mark1russell7/ste-lint/code";

const linter = new ProseLinter(baseConfig({ technicalNouns: ["memory usage"] }), undefined, { extractCode });
const findings = linter.lintText("/** Gives the count. */\nexport const count = 1;\n", "count.ts");
```

## The voice of a text

The option `--voice` shows how much of a text is in the passive voice. The rule `passive-instruction` examines only instructions, and this option examines each sentence. It leaves out code, block quotes and short labels.

```sh
pnpm lint:ste --voice README.md
```

```text
README.md
  3:1  passive, to be  "was deleted"  The old file was deleted.
  7:3  to be           "isn't"  The door isn't open.

4 sentences in 1 file: 1 (25%) in the passive voice, 2 (50%) with a form of "to be".
```

With `--format json`, the output has the two lists of each file. The option gives no error and no warning, so `--max-warnings` does not operate with it.

The function `findVoice` gives the same lists for a text in memory. Each sentence has its place and its words. The function `textVoice` gives the sentences only.

```ts
import { findVoice, textVoice } from "@mark1russell7/ste-lint/core";

findVoice("The file was deleted. The script writes a new one.");
// { sentences: 2,
//   passive: [{ text: "The file was deleted.", line: 1, column: 1, endLine: 1, endColumn: 22, words: ["was deleted"] }],
//   toBe: [{ text: "The file was deleted.", line: 1, column: 1, endLine: 1, endColumn: 22, words: ["was"] }] }

textVoice("The file was deleted. The script writes a new one.");
// { sentences: 2, passive: ["The file was deleted."], toBe: ["The file was deleted."] }
```

For a TypeScript file, give the option `path`, and a `linter` with `extractCode`.

The search for a passive is a heuristic. The file `test/voice-marks.json` has sentences with the voice that their grammar gives. Many of them are difficult, so the share for usual text is different. The two lists are right for 65 of 86 sentences (76%). The parts are:

| List | Right | Wrong |
| --- | --- | --- |
| Passive voice | 35 of the 49 passive sentences, and 31 of the 37 other sentences | It misses questions, conditions, some adverbs and rare participles. It also finds some adjectives, for example "tired". |
| A form of "to be" | 84 of 86 sentences | It reads "it's got" and "she's finished" as "is". |

## Configuration

The tool reads `ste.config.json` in the working directory or in a parent directory. The patterns in the file are relative to the directory of the file. All properties are optional.

```json
{
  "include": ["README.md", "docs/**/*.{md,mdx}", "packages/*/src/**/*.{ts,tsx}"],
  "ignore": ["**/node_modules/**", "**/dist/**", "**/*.test.ts"],
  "technicalNouns": ["monitor", "heartbeat", "main thread"],
  "technicalVerbs": ["install", "flush"],
  "properNouns": ["OpenTelemetry", "Web Worker"],
  "allowedWords": [],
  "rules": { "noun-cluster": "off", "first-person": "error" },
  "wordList": [
    { "id": "via", "severity": "warning" },
    { "match": ["blazingly fast"], "suggest": "\"fast\"" },
    { "match": ["simply"], "severity": "off" }
  ],
  "limits": { "instructionWords": 20, "descriptionWords": 25, "paragraphSentences": 6, "nounClusterNouns": 3 },
  "dictionaryPath": null
}
```

| Property | Function |
| --- | --- |
| `include`, `ignore` | Glob patterns. The syntax has `*`, `**`, `?`, `{a,b}` and `[abc]`. A file name in `include` without glob characters is always examined. |
| `technicalNouns` | The nouns of the project glossary. A term can have more than one word. The noun-cluster rule counts a multi-word term as one noun. |
| `technicalVerbs` | The verbs of the project glossary, in the base form. The tool accepts all forms of each verb. |
| `properNouns` | Names of products, organizations and standards. A name with more than one word counts as one word. |
| `allowedWords` | Other words that the `ing-verb` rule and the `unknown-word` rule accept. |
| `rules` | The severity of each rule: `error`, `warning` or `off`. The setting of `word-list` replaces the severity of all its entries. |
| `wordList` | Entries that change the project word list. Refer to the next section. |
| `limits` | The numeric limits of the rules. |
| `dictionaryPath` | The path of a local dictionary file. Refer to the dictionary section. |

The file `ste.config.schema.json` in this package is a JSON schema for the configuration. To use it, set `"$schema"` in `ste.config.json` to `./node_modules/@mark1russell7/ste-lint/ste.config.schema.json`.

## The project word list

The word list is the style guide of the project. It has common plain-language substitutions, for example "use" for `utilize`, "start" for `initiate` and "before" for `prior to`. The list is in `src/word-list.ts`, and it is not a copy of the ASD-STE100 dictionary.

Each entry has these properties:

- `match`: the words or phrases to find. The match ignores case. The longest phrase wins.
- `suggest`: the words to write instead, as the message shows them. Without `suggest`, the message tells the reader to remove the word.
- `note`: more help for the message.
- `severity`: `error`, `warning` or `off`.
- `verbOnly`: true for a word that can also be a noun, for example `run` and `call`. Then the rule finds the word only where the words near it show a verb.

A configuration entry with the `id` of a default entry changes that entry. The ID of a default entry is its first word, for example `utilize` or `via`. A new entry gets the first word of `match` as its ID. An entry with the severity `off` removes the entry with that ID, and it removes its `match` words from all entries. A word of the glossary (`technicalNouns`, `technicalVerbs`, `properNouns` or `allowedWords`) does not get a word list finding.

## The local dictionary

The ASD-STE100 dictionary is copyrighted. This package does not contain it, and the repository must not contain it. To use the `unknown-word` rule, make a local file from your own copy of the standard. Keep the file outside the repository, or in the folder `.ste/`, which git ignores.

Give the path of the file in one of these two ways. The environment variable has priority.

- Set the environment variable `STE_DICTIONARY`. A relative path starts at the working directory.
- Set `dictionaryPath` in `ste.config.json`. A relative path starts at the directory of the configuration file.

A path can start with `~/` for the home directory. If the file does not exist, the tool writes a message and continues without the `unknown-word` rule.

The file contains JSON. The short form is an array of approved words, with all their forms:

```json
["a", "about", "make", "makes", "made", "valve", "valves"]
```

The full form has entries:

```json
{
  "format": "ste-lint-dictionary",
  "version": 1,
  "entries": [
    { "word": "make", "pos": "verb", "forms": ["makes", "made"] },
    { "word": "valve", "pos": "noun" },
    { "word": "utilize", "pos": "verb", "approved": false, "alternatives": ["use"] }
  ]
}
```

- `word` is necessary. A phrase approves each of its words.
- `pos` is the part of speech. A noun also permits its regular plural. Each verb form must be in `forms`.
- `approved` is `false` for a word that is not approved. The message then gives the `alternatives`.
- The nouns of the dictionary help the noun-cluster rule. The verbs of the dictionary help the instruction heuristic and the missing-subject heuristic.

## Suppression comments

A comment can stop the findings for some text. Give the rule IDs, or no IDs for all rules. Text after ` -- ` is a reason, and the tool ignores it.

- In Markdown, write `<!-- ste-disable-next modal-verb -- quoted text -->`. This comment stops the findings in the next block: a paragraph, a heading, a list item or a table row.
- `<!-- ste-disable -->` and `<!-- ste-enable -->` stop the findings in the text between them. In MDX, write `{/* ste-disable */}`.
- In TypeScript, write `// ste-disable-next` on the line before a doc comment. `// ste-disable` and `// ste-enable` make a range.

## How the heuristics operate

The tool has no part-of-speech tagger. Each heuristic looks at the words near a word. When a heuristic is not sure, it does not report a finding.

- **Instructions.** A sentence is an instruction when its first word is the base form of a known verb. "Do not", "Never" and "Make sure" also start an instruction. The tool first skips adverbs at the start, for example "then" and "please". It also skips a condition clause up to its comma ("If the tests fail, ..."). The next words must not show a noun subject ("Test runs take 5 s").

  The known verbs are a built-in list, the technical verbs and the verbs of the dictionary.
- **Passive voice.** A passive is a form of "be" or "get" and a past participle. In an instruction or in an ordered list, the rule reports each passive. In a condition ("if the file is deleted", "make sure that the server is started"), the participle shows a state, and the rule ignores it.
- **Missing subject.** The rule examines the summary and the `@remarks` text of doc comments. It finds a sentence that starts with one of these words:
  - A verb that ends in `-s`, for example "Returns" or "Creates"
  - An auxiliary verb, for example "Can" in "Can be null."
  - A participle, for example "Called" in "Called when ...".

  A plural noun at the start ("Samples at this value wait ...") is not a verb.
- **Noun clusters.** The rule counts only known nouns: glossary terms, dictionary nouns, a built-in list of common software nouns, abbreviations and code. A word that is frequently a verb does not count.
- **`-ing` verbs.** The rule finds an `-ing` word in these positions:
  - After a form of "be" ("is running")
  - After a preposition, with an object ("by closing the tab")
  - At the start of a clause, with an object
  - After a noun, with an object.

  A noun ("the timing") or an adjective ("existing code") is not a verb.

## Known limits

- The tool cannot know the meaning of a word. It does not find most errors of STE Rules 1.3 and 9.2, for example "release" for a new version, or "listen" for a server port. Only these words have context tests: "about" with a number, "see" for a reference, and some verbs of the word list.
- The heuristics miss some problems and report some false problems. For example, the noun-cluster rule does not count a word that is not on its lists. The `-ing` rule cannot always tell a gerund from a noun.
- A sentence can have a capital letter after an abbreviation or an initial. Then the sentence division can be incorrect.
- The Markdown parser knows only the structure that the rules need. It is not a full CommonMark parser.
- The tool examines only the rules in the table. It does not examine all 53 rules of the standard.

## Development

```sh
pnpm install
pnpm typecheck
pnpm test
pnpm build      # dist/
pnpm lint:ste   # this README, the doc comments of src/ and the text of the site
pnpm --filter @ste-lint/site run dev   # the site, at http://localhost:5173/
```

The site is in `site/`. It uses the entries `./core` and `./code` from the workspace, so it has the same rules as the command line. Its tests compare the findings of the page with the findings of the `Linter` class.

After a change to `src/`, start `pnpm build` and commit `dist/` too. CI fails when `dist/` does not agree with `src/`.

The package started as `@lag/ste-lint` in the [lag](https://github.com/mark1russell7/lag) repository. Its history came with it.

## Disclosure

An AI model (Claude, from Anthropic) wrote most of the text and the code of this repository, under the direction of the author. The tests and the STE linter examine them. The STEMG of ASD-STE100 asks for this disclosure in its white paper on STE and artificial intelligence (June 2026).
