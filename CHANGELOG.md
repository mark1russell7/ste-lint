# @mark1russell7/ste-lint

## 0.14.0

### Minor Changes

- 2922926: The release train: the ranges of `@mark1russell7/files` change to a version outside the old range. This release has breaking changes.

## 0.13.4

### Patch Changes

- Release the files that the current dependencies build. The shipped files differed from npm at the same version, and no code of the package changed (a dependency or tool update).

## 0.13.3

### Patch Changes

- Release the files that the current dependencies build. The shipped files differed from npm at the same version, and no code of the package changed (a dependency or tool update).

## 0.13.2

### Patch Changes

- e4939ad: The function `findVoice` gives the place and the words of each passive sentence and of each sentence with a form of "to be".
  
  - The command line has the option `--voice`. It prints the counts and the places, as text or as JSON.
  - `textVoice` and the rule `passive-instruction` use the same search and the same list of forms. The rules thus know the forms "ain't" and "where's".
  - `ProseLinter.units` tells `onSyntaxError` about a syntax error, as `lintText` does.
  
  PATCH: a feature before 1.0.0.

## 0.13.1

### Patch Changes

- Release the files that the current dependencies build. The shipped files differed from npm at the same version, and no code of the package changed (a dependency or tool update).

## 0.13.0

### Minor Changes

- ff0d58d: The parser is `@babel/parser` 8. The package needs Node `^22.18.0 || >=24.11.0`, because Babel 8 needs it. The findings do not change. MINOR: a higher minimum Node version is a breaking change before 1.0.0.

## 0.12.5

### Patch Changes

- 8557cda: New function `textVoice` on the entries `.` and `./core`. It gives the count of the sentences of a Markdown text, each sentence in the passive voice and each sentence with a form of "to be". It leaves out code, block quotes and short labels.

## 0.12.4

### Patch Changes

- dcfc36b: A new rule, or a new entry of the default word list, can have a day `failsFrom`. Until that day its findings are warnings that `--max-warnings` does not count. PATCH: a feature before 1.0.0.

## 0.12.3

### Patch Changes

- ae0ac19: New rule `code-font`. It finds code that is not in code font: a call, a name, a flag, a package, a file name or a command. The rule is off, and a project turns it on in `rules`.

## 0.12.2

### Patch Changes

- 4eba6a6: The package comes from a build with newer versions of the build tools. Its API does not change.

## 0.12.1

### Patch Changes

- 626fe8d: The tool reads a changeset (`.changeset/*.md`) as its line in the changelog, which has a commit hash before the text.
  
  The hash is one more word of the first sentence. A changeset with a first sentence of 25 words passed, and then its changelog failed. The tool finds this problem in the changeset, at the line of the sentence. To examine the changesets, add `.changeset/*.md` to `include`.
  
  PATCH: a feature before 1.0.0, and no export changes.
- 626fe8d: The tool reads code with `@babel/parser` and `js-tokens` in place of the TypeScript 6 compiler. The compiler is not a dependency, so a project can use TypeScript 7.
  
  - The tool also examines the text of a JSX element that is a full expression or the value of an attribute, for example `note={<p>Text</p>}`.
  - A TSX or JSX file with a syntax error gives a message, because the tool then examines only its doc comments. The option `onSyntaxError` of the linter gives the same data.
  
  PATCH: a feature before 1.0.0, and no export changes.

## 0.12.0

### Minor Changes

- ac3163b: The release train: the ranges of @mark1russell7/files change to a version outside the old range. This release has breaking changes.

## 0.11.0

### Minor Changes

- 464396c: The release train: the ranges of @mark1russell7/files change to a version outside the old range. This release has breaking changes.

## 0.10.0

### Minor Changes

- 3ad4fb4: The release train: the ranges of @mark1russell7/files change to a version outside the old range. This release has breaking changes.
- 9b0ddf5: The release train: the ranges of @mark1russell7/files change to a version outside the old range. This release has breaking changes.

### Patch Changes

- 570606d: An automated dependency update changes the shipped files, so this PATCH ships them.
