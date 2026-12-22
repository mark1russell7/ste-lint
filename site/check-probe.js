// The probe of the playground. The site check of the Pages workflow runs it in a browser, at each width,
// before the deploy (site-check-probe in .github/workflows/pages.yml). A failed check stops the deploy.
// The helpers check, until, $, $$, type and click come from the site check (the README of site-pages).

const findings = () => $$("#findings li.finding");
const rules = () => findings().map((li) => li.querySelector(".rule-id")?.textContent ?? "");

check("the sample text gives findings", await until(() => findings().length > 0), `${findings().length} findings`);

const labels = $$("#findings li.finding .fixes button").map((button) => button.textContent ?? "");
check("the fix buttons show no straight quotes", labels.length > 0 && labels.every((label) => !label.includes('"')), labels.slice(0, 3).join(", "));

// The backdrop gives the text area its height, so a long text with a last empty line has no hidden line.
type("#editor", "Restart the server.\n".repeat(40));
const editor = $("#editor");
check("the text area shows each line of a long text", await until(() => editor.clientHeight > 320 && editor.scrollHeight <= editor.clientHeight + 1), `${editor.scrollHeight} px of text in ${editor.clientHeight} px`);

type("#editor", "You should restart the server.");
check("a new text gives the modal-verb finding", await until(() => rules().includes("modal-verb")), rules().join(", "));

const message = $("#findings li.finding .msg")?.textContent ?? "";
check("a message shows an opening and a closing quote", message.includes("“") && message.includes("”") && !message.includes('"'), message);

type("#editor", "Restart the server.");
check("an STE text gives no findings", await until(() => findings().length === 0 && $("#findings li.empty") !== null), rules().join(", "));

check("the rules explorer shows the rule cards", $$("#catalog .rule-card").length >= 10, `${$$("#catalog .rule-card").length} cards`);

// The arrow keys move the choice of a filter and the focus. The choice goes around at each end.
const press = (target, key) => $(target)?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
const kind = () => $('#kind-filter [aria-checked="true"]')?.dataset.value;
const stops = () => $$("#kind-filter button").filter((button) => button.tabIndex === 0).length;
press("#kind-filter", "ArrowLeft");
check("the left arrow goes from the first filter to the last", kind() === "word" && document.activeElement?.dataset.value === "word", kind());
check("the filter shows the word list only", await until(() => $$("#catalog .rule-card").length === 0), `${$$("#catalog .rule-card").length} cards`);
press("#kind-filter", "ArrowRight");
check("the right arrow goes back to the first filter", kind() === "all" && stops() === 1, `${kind()}, ${stops()} focus stops`);

// The mode of the doc comments loads the parser of the code on demand, in its own chunk.
const sample = $("#sample");
sample.value = "doc";
sample.dispatchEvent(new Event("change", { bubbles: true }));
check("the TypeScript sample gives the findings of its doc comments", await until(() => rules().includes("modal-verb")), rules().join(", "));

type("#editor", "/** This function gives the version. */\nexport const should = <T,>(value: T): T => value;\n");
check("the code of a TypeScript text gives no findings", await until(() => findings().length === 0 && $("#findings li.empty") !== null), rules().join(", "));
