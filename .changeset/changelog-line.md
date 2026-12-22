---
"@mark1russell7/ste-lint": patch
---

The tool reads a changeset (`.changeset/*.md`) as its line in the changelog, which has a commit hash before the text.

The hash is one more word of the first sentence. A changeset with a first sentence of 25 words passed, and then its changelog failed. The tool finds this problem in the changeset, at the line of the sentence. To examine the changesets, add `.changeset/*.md` to `include`.

PATCH: a feature before 1.0.0, and no export changes.
