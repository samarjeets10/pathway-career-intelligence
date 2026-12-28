import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { JOB_STATUSES, STATUS_LABEL } from "../constants";
import { useJobs } from "../hooks/useJobs";
import StatusBadge from "../components/StatusBadge";

const fieldClass = "rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring";
const PAGE_SIZE = 10;

function JobList() {
    const [status, setStatus] = useState("");
    const [page, setPage] = useState(1);

    const { data, isLoading, error } = useJobs({ page, limit: PAGE_SIZE, ...(status && { status }) });
    const jobs = data?.items ?? [];
    const pagination = data?.pagination;

    const onFilter = (value) => {
        setStatus(value);
        setPage(1);
    };

    return (
        <div className="mx-auto w-full max-w-4xl space-y-6">
            <section className="flex flex-wrap items-end justify-between gap-3">
                <div className="space-y-2">
                    <h1 className="text-3xl font-semibold tracking-tight">Jobs</h1>
                    <p className="text-sm text-muted-foreground">Save job descriptions and track where each application stands.</p>
                </div>
                <Link to="/dashboard/jobs/new" className={buttonVariants()}>
                    <Plus size={16} /> Add job
                </Link>
            </section>

            <div className="flex items-center gap-2">
                <label className="text-sm text-muted-foreground">Status</label>
                <select value={status} onChange={(e) => onFilter(e.target.value)} className={fieldClass}>
                    <option value="">All</option>
                    {JOB_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                </select>
            </div>

            {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
            {error && <p className="text-sm text-destructive">{error.message}</p>}
            {!isLoading && !error && jobs.length === 0 && (
                <p className="text-sm text-muted-foreground">
                    {status ? "No jobs with this status." : "No saved jobs yet. Add your first one."}
                </p>
            )}

            <ul className="space-y-3">
                {jobs.map((job) => (
                    <li key={job._id}>
                        <Link
                            to={`/dashboard/jobs/${job._id}`}
                            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4 hover:bg-muted/50"
                        >
                            <div className="min-w-0">
                                <p className="truncate text-sm font-medium">{job.title}</p>
                                <p className="truncate text-xs text-muted-foreground">
                                    {job.company}{job.location ? ` · ${job.location}` : ""} · {job.requiredSkills?.length ?? 0} required skills ·{" "}
                                    {new Date(job.createdAt).toLocaleDateString()}
                                </p>
                            </div>
                            <StatusBadge status={job.status} />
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
        </div>
    );
}

export default JobList;