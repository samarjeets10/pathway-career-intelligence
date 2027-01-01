import React, { useState } from 'react'
import { Button } from '@/components/ui/button';
import Chip from './Chip';
import { useAnalyzeAts } from '../hooks/useResumes';
import { useJobs } from '@/features/jobs/hooks/useJobs';

const fieldClass = "w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring";

const STATUS_STYLE = {
    pass: "bg-green-500/10 text-green-700 dark:text-green-400",
    warn: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
    fail: "bg-red-500/10 text-red-700 dark:text-red-400"
};

const STATUS_LABEL = { pass: "Good", warn: "Improve", fail: "Fix" };

export const scoreColor = (score) =>
    score >= 80 ? "text-green-600" : score >= 60 ? "text-amber-600" : "text-red-600";

function ChipRow({ label, items, tone }) {
    if (!items?.length) return null;
    return (
        <div className="space-y-1">
            <p className="text-xs text-muted-foreground">{label}</p>
            <div className="flex flex-wrap gap-1.5">
                {items.map((item) => <Chip key={item} tone={tone}>{item}</Chip>)}
            </div>
        </div>
    );
}

function CheckDetails({ check }) {
    const d = check.details;
    if (!d) return null;

    if (check.id === "keywords") {
        return (
            <div className="space-y-2">
                <ChipRow label="Required skills you have" items={d.requiredMatched} tone="good" />
                <ChipRow label="Required skills missing" items={d.requiredMissing} tone="bad" />
                <ChipRow label="Preferred skills you have" items={d.preferredMatched} tone="good" />
                <ChipRow label="Preferred skills missing" items={d.preferredMissing} />
            </div>
        );
    }
    if (check.id === "skillEvidence") {
        return <ChipRow label="Listed but not used in Experience or Projects" items={d.unevidencedSkills} />;
    }
    if (check.id === "bullets" && d.weakStartExamples?.length) {
        return (
            <div className="space-y-1">
                <p className="text-xs text-muted-foreground">Bullets without a strong action verb</p>
                <ul className="list-disc space-y-1 pl-5 text-xs">
                    {d.weakStartExamples.map((b) => <li key={b}>{b}</li>)}
                </ul>
            </div>
        );
    }
    return null;
}
export function CheckRow({ check }) {
    return (
        <li className="space-y-2 rounded-lg border p-4">
            <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-medium">{check.label}</p>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLE[check.status]}`}>
                    {STATUS_LABEL[check.status]}
                </span>
            </div>
            <p className="text-sm text-muted-foreground">{check.message}</p>
            {check.hint && <p className="text-xs">Tip: {check.hint}</p>}
            <CheckDetails check={check} />
        </li>
    );
}


function AtsPanel({ resumeId }) {

    const analyze = useAnalyzeAts();
    const [jobTitle, setJobTitle] = useState("");
    const [jobDescription, setJobDescription] = useState("");
    const [jobId, setJobId] = useState("");

    const { data: jobsData } = useJobs({ page: 1, limit: 50 });
    const savedJobs = jobsData?.items ?? [];

    const onSubmit = (e) => {
        e.preventDefault();

        if (jobId) return analyze.mutate({ id: resumeId, jobId });

        const description = jobDescription.trim();
        analyze.mutate({
            id: resumeId,
            jobDescription: description || undefined,
            jobTitle: description && jobTitle.trim() ? jobTitle.trim() : undefined
        });
    }

    const analysis = analyze.data?.analysis;


  return (
    <section className="space-y-4 rounded-xl border bg-card p-5">
        <div className="space-y-1">
            <h2 className="text-lg font-semibold">ATS check</h2>
            <p className="text-sm text-muted-foreground">
                Rule-based checks of how readable and well-structured this resume is. Paste a job description to also
                score keyword coverage. This is a transparent estimate, not a real ATS score.
            </p>
        </div>

        <form onSubmit={onSubmit} className="space-y-3">
            {savedJobs.length > 0 && (
                    <select value={jobId} onChange={(e) => setJobId(e.target.value)} className={fieldClass}>
                        <option value="">Paste a job description instead</option>
                        {savedJobs.map((job) => (
                            <option key={job._id} value={job._id}>{job.title} — {job.company}</option>
                        ))}
                    </select>
                )}
                {!jobId && (
                    <textarea
                        rows={5}
                        maxLength={15000}
                        value={jobDescription}
                        onChange={(e) => setJobDescription(e.target.value)}
                        className={fieldClass}
                        placeholder="Job description (optional)"
                    />
                )}
                {!jobId && jobDescription.trim() && (
                <input
                    value={jobTitle}
                    maxLength={120}
                    onChange={(e) => setJobTitle(e.target.value)}
                    className={fieldClass}
                    placeholder="Job title (optional), e.g. Backend Developer"
                />
            )}
            {analyze.error && <p className="text-sm text-destructive">{analyze.error.message}</p>}
            <Button type="submit" disabled={analyze.isPending}>
                {analyze.isPending ? "Analyzing…" : analysis ? "Run again" : "Run ATS check"}
            </Button>
        </form>

        {analysis && (
            <div className="space-y-4">
                <div className="flex items-end gap-3">
                    <span className={`text-5xl font-semibold ${scoreColor(analysis.score)}`}>{analysis.score}</span>
                    <span className="pb-1 text-sm text-muted-foreground">
                        / 100 · {analysis.summary.passed} good · {analysis.summary.warnings} to improve · {analysis.summary.failed} to fix
                    </span>
                </div>
                <ul className="space-y-3">
                    {analysis.checks.map((check) => <CheckRow key={check.id} check={check} />)}
                </ul>
                <p className="text-xs text-muted-foreground">
                    Rules {analysis.rulesVersion} · analysed version {analyze.data.versionNumber}
                </p>
            </div>
        )}
    </section>
  )
}

export default AtsPanel