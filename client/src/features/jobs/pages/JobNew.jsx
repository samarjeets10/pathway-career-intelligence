import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useCreateJob } from "../hooks/useJobs";
import JobForm from "../components/JobForm";

function JobNew() {
    const navigate = useNavigate();
    const create = useCreateJob();

    return (
        <div className="mx-auto w-full max-w-4xl space-y-6">
            <Link to="/dashboard/jobs" className="flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
                <ArrowLeft size={16} /> All jobs
            </Link>

            <section className="space-y-2">
                <h1 className="text-3xl font-semibold tracking-tight">Add a job</h1>
                <p className="text-sm text-muted-foreground">
                    Required and preferred skills are detected from the description automatically.
                </p>
            </section>

            <JobForm
                submitLabel="Save job"
                isPending={create.isPending}
                serverError={create.error?.message}
                onSubmit={(payload) =>
                    create.mutate(payload, { onSuccess: (job) => navigate(`/dashboard/jobs/${job._id}`) })
                }
            />
        </div>
    );
}

export default JobNew;