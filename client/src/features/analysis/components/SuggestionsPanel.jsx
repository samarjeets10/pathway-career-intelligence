import { Button } from "@/components/ui/button";
import { useGenerateSuggestions } from "../hooks/useAnalysis";

function SuggestionItem({ item }) {
    if (item.type === "rewrite_bullet") {
        return (
            <li className="space-y-2 rounded-lg border p-4 text-sm">
                <div>
                    <p className="text-xs text-muted-foreground">Your bullet</p>
                    <p className="text-muted-foreground line-through decoration-muted-foreground/40">{item.original}</p>
                </div>
                <div>
                    <p className="text-xs text-muted-foreground">Suggested</p>
                    <p>{item.suggestion}</p>
                </div>
                <div className="flex items-start justify-between gap-3">
                    <p className="text-xs text-muted-foreground">{item.reason}</p>
                    <Button variant="outline" size="sm" onClick={() => navigator.clipboard?.writeText(item.suggestion)}>Copy</Button>
                </div>
            </li>
        );
    }
    return (
        <li className="space-y-1 rounded-lg border p-4 text-sm">
            <p>{item.suggestion}</p>
            <p className="text-xs text-muted-foreground">{item.reason}</p>
        </li>
    );
}

function SuggestionsPanel({ analysis }) {
    const generate = useGenerateSuggestions();
    const suggestions = analysis.suggestions;
    const hasSuggestions = suggestions?.items?.length > 0;

    return (
        <section className="space-y-4 rounded-xl border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                    <h2 className="text-lg font-semibold">AI suggestions</h2>
                    <p className="text-sm text-muted-foreground">
                        Wording improvements for this job. Each rewrite is checked so it can't add skills or numbers that aren't in your original bullet. Review before using.
                    </p>
                </div>
                <Button size="sm" disabled={generate.isPending} onClick={() => generate.mutate(analysis._id)}>
                    {generate.isPending ? "Generating…" : hasSuggestions ? "Regenerate" : "Generate suggestions"}
                </Button>
            </div>

            {generate.error && <p className="text-sm text-destructive">{generate.error.message}</p>}

            {hasSuggestions && (
                <>
                    <p className="text-sm">{suggestions.summary}</p>
                    <ul className="space-y-3">
                        {suggestions.items.map((item, i) => <SuggestionItem key={i} item={item} />)}
                    </ul>
                    <p className="text-xs text-muted-foreground">
                        {suggestions.model} · {suggestions.promptVersion}
                        {suggestions.rejectedCount > 0 && ` · ${suggestions.rejectedCount} unsafe suggestion(s) removed`}
                    </p>
                </>
            )}
        </section>
    );
}

export default SuggestionsPanel;