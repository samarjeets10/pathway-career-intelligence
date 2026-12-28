import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { EMPLOYMENT_TYPES, JOB_STATUSES, STATUS_LABEL } from "../constants";
import { jobFormSchema, toPayload } from "../schemas/job.schema";

const fieldClass = "w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring";

const EMPTY = {
    title: "",
    company: "",
    location: "",
    employmentType: "full-time",
    status: "saved",
    sourceUrl: "",
    description: "",
    notes: ""
};

function Field({ label, error, children }) {
    return (
        <div className="space-y-1">
            <label className="text-sm font-medium">{label}</label>
            {children}
            {error && <p className="text-xs text-destructive">{error.message}</p>}
        </div>
    )
};


function JobForm({ defaultValues, onSubmit, isPending, serverError, submitLabel = "Save job", onCancel }) {
    const {
        register,
        handleSubmit,
        formState: { errors }
    } = useForm({
        resolver: zodResolver(jobFormSchema),
        defaultValues: { ...EMPTY, ...defaultValues }
    });

    return (
        <form onSubmit={handleSubmit((values) => onSubmit(toPayload(values)))} className="space-y-4 rounded-xl border bg-card p-5">
            <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Job title" error={errors.title}>
                    <input {...register("title")} className={fieldClass} placeholder="Backend Developer" />
                </Field>
                <Field label="Company" error={errors.company}>
                    <input {...register("company")} className={fieldClass} placeholder="Acme Corp" />
                </Field>
                <Field label="Location (optional)" error={errors.location}>
                    <input {...register("location")} className={fieldClass} placeholder="Remote, Pune…" />
                </Field>
                <Field label="Source link (optional)" error={errors.sourceUrl}>
                    <input {...register("sourceUrl")} className={fieldClass} placeholder="https://…" />
                </Field>
                <Field label="Employment type" error={errors.employmentType}>
                    <select {...register("employmentType")} className={fieldClass}>
                        {EMPLOYMENT_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
                    </select>
                </Field>
                <Field label="Status" error={errors.status}>
                    <select {...register("status")} className={fieldClass}>
                        {JOB_STATUSES.map((status) => <option key={status} value={status}>{STATUS_LABEL[status]}</option>)}
                    </select>
                </Field>
            </div>

            <Field label="Job description" error={errors.description}>
                <textarea {...register("description")} rows={10} className={fieldClass} placeholder="Paste the full job description…" />
            </Field>

            <Field label="Notes (optional)" error={errors.notes}>
                <textarea {...register("notes")} rows={3} className={fieldClass} placeholder="Recruiter name, deadline, anything useful…" />
            </Field>

            {serverError && <p className="text-sm text-destructive">{serverError}</p>}

            <div className="flex gap-2">
                <Button type="submit" disabled={isPending}>{isPending ? "Saving…" : submitLabel}</Button>
                {onCancel && <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>}
            </div>
        </form>
    );
};

export default JobForm;



