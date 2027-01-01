import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Pencil, Trash2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import Chip from "@/features/resumes/components/Chip";
import { JOB_STATUSES, STATUS_LABEL } from "../constants";
import { useDeleteJob, useJob, useUpdateJob } from "../hooks/useJobs";
import JobForm from "../components/JobForm";
import StatusBadge from "../components/StatusBadge";

const fieldClass = "rounded-lg border bg-background px-3 py-1.5 text-sm outline-none focus:ring-1 focus:ring-ring";

function SkillRow({ label, skills, tone }) {
    return (
        <div className="space-y-2">
            <h2 className="text-lg font-semibold">{label}</h2>
            {skills?.length ? (
                <div className="flex flex-wrap gap-1.5">{skills.map((s) => <Chip key={s} tone={tone}>{s}</Chip>)}</div>
            ) : (
                <p className="text-sm text-muted-foreground">None detected.</p>
            )}
        </div>
    );
}

function JobDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { data: job, isLoading, error } = useJob(id);
    const update = useUpdateJob();
    const remove = useDeleteJob();
    const [editing, setEditing] = useState(false);

    const onDelete = () => {
        if (window.confirm(`Delete "${job.title}"? This cannot be undone.`)) {
            remove.mutate(id, { onSuccess: () => navigate("/dashboard/jobs") });
        }
    };

    return (
        <div className="mx-auto w-full max-w-4xl space-y-6">
            <Link to="/dashboard/jobs" className="flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
                <ArrowLeft size={16} /> All jobs
            </Link>
            <Link to={`/dashboard/analysis?jobId=${job._id}`} className={buttonVariants({ size: "sm" })}>Check a resume against this job</Link>

            {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
            {error && <p className="text-sm text-destructive">{error.message}</p>}

            {job && editing && (
                <JobForm
                    defaultValues={{
                        title: job.title,
                        company: job.company,
                        location: job.location ?? "",
                        employmentType: job.employmentType,
                        status: job.status,
                        sourceUrl: job.sourceUrl ?? "",
                        description: job.description,
                        notes: job.notes ?? ""
                    }}
                    submitLabel="Save changes"
                    isPending={update.isPending}
                    serverError={update.error?.message}
                    onCancel={() => setEditing(false)}
                    onSubmit={(data) => update.mutate({ id, data }, { onSuccess: () => setEditing(false) })}
                />
            )}

            {job && !editing && (
                <>
                    <section className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-2">
                            <h1 className="text-3xl font-semibold tracking-tight">{job.title}</h1>
                            <p className="text-sm text-muted-foreground">
                                {job.company}{job.location ? ` · ${job.location}` : ""} · {job.employmentType}
                            </p>
                            {job.sourceUrl && (
                                <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-sm underline">
                                    Open original posting
                                </a>
                            )}
                        </div>
                        <div className="flex items-center gap-2">
                            <StatusBadge status={job.status} />
                            <select
                                value={job.status}
                                disabled={update.isPending}
                                onChange={(e) => update.mutate({ id, data: { status: e.target.value } })}
                                className={fieldClass}
                            >
                                {JOB_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                            </select>
                        </div>
                    </section>

                    {(update.error || remove.error) && (
                        <p className="text-sm text-destructive">{(update.error || remove.error).message}</p>
                    )}

                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" size="sm" onClick={() => setEditing(true)}><Pencil size={14} /> Edit</Button>
                        <Button variant="outline" size="sm" disabled={remove.isPending} onClick={onDelete}><Trash2 size={14} /> Delete</Button>
                        <Link to="/dashboard/analysis" className={buttonVariants({ size: "sm" })}>Check a resume against this job</Link>
                    </div>

                    <section className="space-y-4 rounded-xl border bg-card p-5">
                        <SkillRow label="Required skills" skills={job.requiredSkills} tone="good" />
                        <SkillRow label="Preferred skills" skills={job.preferredSkills} />
                    </section>

                    <section className="space-y-2 rounded-xl border bg-card p-5">
                        <h2 className="text-lg font-semibold">Job description</h2>
                        <pre className="whitespace-pre-wrap font-sans text-sm">{job.description}</pre>
                    </section>

                    {job.notes && (
                        <section className="space-y-2 rounded-xl border bg-card p-5">
                            <h2 className="text-lg font-semibold">Notes</h2>
                            <p className="whitespace-pre-wrap text-sm">{job.notes}</p>
                        </section>
                    )}
                </>
            )}
        </div>
    );
}

export default JobDetail;