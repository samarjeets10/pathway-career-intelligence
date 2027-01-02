import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import Chip from "@/features/resumes/components/Chip";
import { CheckRow, scoreColor } from "@/features/resumes/components/AtsPanel";
import { useAnalysis, useDeleteAnalysis } from "../hooks/useAnalysis";
import SuggestionsPanel from "../components/SuggestionsPanel";

const SEVERITY_STYLE = {
    high: "bg-red-500/10 text-red-700 dark:text-red-400",
    medium: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
    low: "bg-muted text-muted-foreground"
};

function ScoreCard({ label, value, note }) {
    return (
        <div className="rounded-xl border bg-card p-5">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className={`text-5xl font-semibold ${scoreColor(value ?? 0)}`}>{value ?? "–"}<span className="text-lg text-muted-foreground"> / 100</span></p>
            {note && <p className="mt-1 text-xs text-muted-foreground">{note}</p>}
        </div>
    );
}

function Skills({ label, items, tone }) {
    if (!items?.length) return null;
    return (
        <div className="space-y-1">
            <p className="text-xs text-muted-foreground">{label}</p>
            <div className="flex flex-wrap gap-1.5">{items.map((s) => <Chip key={s} tone={tone}>{s}</Chip>)}</div>
        </div>
    );
}

function AnalysisDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { data: a, isLoading, error } = useAnalysis(id);
    const remove = useDeleteAnalysis();

    const onDelete = () => {
        if (window.confirm("Delete this analysis? This cannot be undone.")) {
            remove.mutate(id, { onSuccess: () => navigate("/dashboard/analysis") });
        }
    };

    return (
        <div className="mx-auto w-full max-w-4xl space-y-6">
            <Link to="/dashboard/analysis" className="flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
                <ArrowLeft size={16} /> All analyses
            </Link>

            {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
            {error && <p className="text-sm text-destructive">{error.message}</p>}

            {a && (
                <>
                    <section className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-2">
                            <h1 className="text-3xl font-semibold tracking-tight">{a.jobSnapshot.title} — {a.jobSnapshot.company}</h1>
                            <p className="text-sm text-muted-foreground">
                                <Link to={`/dashboard/resumes/${a.resume}`} className="underline">{a.resumeTitle}</Link> (v{a.resumeVersionNumber}) vs{" "}
                                <Link to={`/dashboard/jobs/${a.job}`} className="underline">the saved job</Link> · {new Date(a.createdAt).toLocaleString()}
                            </p>
                        </div>
                        <Button variant="outline" size="sm" disabled={remove.isPending} onClick={onDelete}><Trash2 size={14} /> Delete</Button>
                    </section>
                    {remove.error && <p className="text-sm text-destructive">{remove.error.message}</p>}

                    <div className="grid gap-4 sm:grid-cols-2">
                        <ScoreCard label="Skill match" value={a.matchScore} note="Required skills count double." />
                        <ScoreCard label="ATS readiness" value={a.ats?.score} note={`${a.ats?.summary?.passed ?? 0} good · ${a.ats?.summary?.warnings ?? 0} to improve · ${a.ats?.summary?.failed ?? 0} to fix`} />
                    </div>

                    <section className="space-y-4 rounded-xl border bg-card p-5">
                        <h2 className="text-lg font-semibold">Skills</h2>
                        <Skills label="Required — you have" items={a.requiredMatched} tone="good" />
                        <Skills label="Required — missing" items={a.requiredMissing} tone="bad" />
                        <Skills label="Preferred — you have" items={a.preferredMatched} tone="good" />
                        <Skills label="Preferred — missing" items={a.preferredMissing} />
                    </section>

                    {a.gaps?.length > 0 && (
                        <section className="space-y-3 rounded-xl border bg-card p-5">
                            <h2 className="text-lg font-semibold">Skill gaps</h2>
                            <ul className="space-y-2">
                                {a.gaps.map((g) => (
                                    <li key={g.skill} className="flex items-center justify-between gap-3 text-sm">
                                        <span>{g.skill} <span className="text-xs text-muted-foreground">({g.type})</span></span>
                                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${SEVERITY_STYLE[g.severity]}`}>{g.severity}</span>
                                    </li>
                                ))}
                            </ul>
                            <p className="text-xs text-muted-foreground">Only close a gap if you genuinely have the skill; don't add skills you don't have.</p>
                        </section>
                    )}

                    <SuggestionsPanel analysis={a} /> 

                    <section className="space-y-3">
                        <h2 className="text-lg font-semibold">ATS checks</h2>
                        <ul className="space-y-3">{a.ats?.checks?.map((check) => <CheckRow key={check.id} check={check} />)}</ul>
                    </section>

                    <p className="text-xs text-muted-foreground">Engines: {a.engine?.match} · {a.engine?.ats}</p>
                </>
            )}
        </div>
    );
}

export default AnalysisDetail;