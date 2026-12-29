---
"@mark1russell7/ste-lint": patch
---

The function `findVoice` gives the place and the words of each passive sentence and of each sentence with a form of "to be".

- The command line has the option `--voice`. It prints the counts and the places, as text or as JSON.
- `textVoice` and the rule `passive-instruction` use the same search and the same list of forms. The rules thus know the forms "ain't" and "where's".
- `ProseLinter.units` tells `onSyntaxError` about a syntax error, as `lintText` does.

PATCH: a feature before 1.0.0.
