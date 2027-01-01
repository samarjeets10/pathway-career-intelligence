import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useJobs } from "@/features/jobs/hooks/useJobs";
import { scoreColor } from "@/features/resumes/components/AtsPanel";
import { useResumes } from "@/features/resumes/hooks/useResumes";
import { useAnalyses, useCreateAnalysis } from "../hooks/useAnalysis";

const fieldClass = "w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring";
const PAGE_SIZE = 10;

function AnalysisHub() {
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const { data: resumes = [] } = useResumes();
    const { data: jobsData } = useJobs({ page: 1, limit: 50 });
    const jobs = jobsData?.items ?? [];

    const [resumeChoice, setResumeChoice] = useState(params.get("resumeId") || "");
    const [jobChoice, setJobChoice] = useState(params.get("jobId") || "");
    const [page, setPage] = useState(1);

    const create = useCreateAnalysis();
    const { data, isLoading, error } = useAnalyses({ page, limit: PAGE_SIZE });
    const items = data?.items ?? [];
    const pagination = data?.pagination;

    // Default to the user's default resume until they pick another.
    const resumeId = resumeChoice || resumes.find((r) => r.isDefault)?._id || resumes[0]?._id || "";
    const jobId = jobChoice;

    const onRun = (e) => {
        e.preventDefault();
        create.mutate({ resumeId, jobId }, { onSuccess: (analysis) => navigate(`/dashboard/analysis/${analysis._id}`) });
    };

    return (
        <div className="mx-auto w-full max-w-4xl space-y-6">
            <section className="space-y-2">
                <h1 className="text-3xl font-semibold tracking-tight">Resume Analysis</h1>
                <p className="text-sm text-muted-foreground">
                    Compare a resume with a saved job: skill match, gaps and ATS readiness. Every run is saved so you can compare over time.
                </p>
            </section>

            {resumes.length === 0 || jobs.length === 0 ? (
                <p className="rounded-xl border bg-card p-5 text-sm text-muted-foreground">
                    You need at least one{" "}
                    {resumes.length === 0 && <Link to="/dashboard/resumes" className="underline">resume</Link>}
                    {resumes.length === 0 && jobs.length === 0 && " and one "}
                    {jobs.length === 0 && <Link to="/dashboard/jobs/new" className="underline">saved job</Link>} to run an analysis.
                </p>
            ) : (
                <form onSubmit={onRun} className="space-y-3 rounded-xl border bg-card p-5">
                    <h2 className="text-lg font-semibold">New analysis</h2>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                            <label className="text-sm font-medium">Resume</label>
                            <select value={resumeId} onChange={(e) => setResumeChoice(e.target.value)} className={fieldClass}>
                                {resumes.map((r) => <option key={r._id} value={r._id}>{r.title}{r.isDefault ? " (default)" : ""}</option>)}
                            </select>
                        </div>
                        <div className="space-y-1">
                            <label className="text-sm font-medium">Job</label>
                            <select value={jobId} onChange={(e) => setJobChoice(e.target.value)} className={fieldClass}>
                                <option value="">Select a job…</option>
                                {jobs.map((j) => <option key={j._id} value={j._id}>{j.title} — {j.company}</option>)}
                            </select>
                        </div>
                    </div>
                    {create.error && <p className="text-sm text-destructive">{create.error.message}</p>}
                    <Button type="submit" disabled={!resumeId || !jobId || create.isPending}>
                        {create.isPending ? "Analyzing…" : "Run analysis"}
                    </Button>
                </form>
            )}

            <p className="text-xs text-muted-foreground">
                Only want an ATS check without a job? Open a resume from <Link to="/dashboard/resumes" className="underline">My Resumes</Link>.
            </p>

            <section className="space-y-3">
                <h2 className="text-lg font-semibold">History</h2>
                {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
                {error && <p className="text-sm text-destructive">{error.message}</p>}
                {!isLoading && !error && items.length === 0 && <p className="text-sm text-muted-foreground">No analyses yet.</p>}

                <ul className="space-y-3">
                    {items.map((a) => (
                        <li key={a._id}>
                            <Link to={`/dashboard/analysis/${a._id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 hover:bg-muted/50">
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium">{a.jobSnapshot?.title} — {a.jobSnapshot?.company}</p>
                                    <p className="truncate text-xs text-muted-foreground">
                                        {a.resumeTitle} (v{a.resumeVersionNumber}) · {new Date(a.createdAt).toLocaleString()}
                                    </p>
                                </div>
                                <div className="flex items-center gap-4 text-sm">
                                    <span>Match <strong className={scoreColor(a.matchScore)}>{a.matchScore}</strong></span>
                                    <span>ATS <strong className={scoreColor(a.ats?.score ?? 0)}>{a.ats?.score ?? "–"}</strong></span>
                                </div>
                            </Link>
                        </li>
                    ))}
                </ul>

                {pagination && pagination.totalPages > 1 && (
                    <div className="flex items-center justify-between">
                        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</Button>
                        <span className="text-xs text-muted-foreground">Page {pagination.page} of {pagination.totalPages}</span>
                        <Button variant="outline" size="sm" disabled={page >= pagination.totalPages} onClick={() => setPage((p) => p + 1)}>Next</Button>
                    </div>
                )}
            </section>
        </div>
    );
}

export default AnalysisHub;