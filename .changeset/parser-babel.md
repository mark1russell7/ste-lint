---
"@mark1russell7/ste-lint": patch
---

The tool reads code with `@babel/parser` and `js-tokens` in place of the TypeScript 6 compiler. The compiler is not a dependency, so a project can use TypeScript 7.

- The tool also examines the text of a JSX element that is a full expression or the value of an attribute, for example `note={<p>Text</p>}`.
- A TSX or JSX file with a syntax error gives a message, because the tool then examines only its doc comments. The option `onSyntaxError` of the linter gives the same data.

PATCH: a feature before 1.0.0, and no export changes.
