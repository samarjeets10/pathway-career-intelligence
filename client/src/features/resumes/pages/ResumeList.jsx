import { useState } from "react";
import { Link } from "react-router-dom";
import { Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDeleteResume, useResumes, useUpdateResume, useUploadResume } from "../hooks/useResumes";

const fieldClass = "w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring";
const MAX_SIZE = 3 * 1024 * 1024; // matches the server limit

function ResumeList() {
    const { data: resumes = [], isLoading, error } = useResumes();
    const upload = useUploadResume();
    const update = useUpdateResume();
    const remove = useDeleteResume();

    const [title, setTitle] = useState("");
    const [file, setFile] = useState(null);
    const [fileError, setFileError] = useState("");
    const [formKey, setFormKey] = useState(0); // changing the key clears the file input

    const onFile = (e) => {
        const picked = e.target.files?.[0];
        setFile(null);
        setFileError("");

        if (!picked) return;
        if (picked.type !== "application/pdf") return setFileError("Only PDF files are allowed.");
        if (picked.size > MAX_SIZE) return setFileError("File must be under 3MB.");
        setFile(picked);
    };

    const onSubmit = (e) => {
        e.preventDefault();
        if (!file) return setFileError("Please attach your resume PDF.");

        upload.mutate(
            { title: title.trim(), file },
            {
                onSuccess: () => {
                    setTitle("");
                    setFile(null);
                    setFormKey((k) => k + 1);
                }
            }
        );
    };

    const onDelete = (resume) => {
        if (window.confirm(`Delete "${resume.title}" and all its versions? This cannot be undone.`)) {
            remove.mutate(resume._id);
        }
    };

    const actionError = update.error || remove.error;

    return (
        <div className="mx-auto w-full max-w-4xl space-y-6">
            <section className="space-y-2">
                <h1 className="text-3xl font-semibold tracking-tight">My Resumes</h1>
                <p className="text-sm text-muted-foreground">
                    Keep a resume per target role. Each upload is parsed into sections and skills, ready for ATS checks.
                </p>
            </section>

            <form key={formKey} onSubmit={onSubmit} className="space-y-3 rounded-xl border bg-card p-5">
                <h2 className="text-lg font-semibold">Upload a resume</h2>
                <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                        <label className="text-sm font-medium">Name</label>
                        <input
                            required
                            maxLength={80}
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className={fieldClass}
                            placeholder="e.g. Backend Developer Resume"
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-sm font-medium">PDF (max 3MB)</label>
                        <input type="file" accept="application/pdf" onChange={onFile} className={fieldClass} />
                    </div>
                </div>
                {fileError && <p className="text-xs text-destructive">{fileError}</p>}
                {upload.error && <p className="text-sm text-destructive">{upload.error.message}</p>}
                <Button type="submit" disabled={upload.isPending}>
                    {upload.isPending ? "Uploading…" : "Upload resume"}
                </Button>
            </form>

            {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
            {error && <p className="text-sm text-destructive">{error.message}</p>}
            {actionError && <p className="text-sm text-destructive">{actionError.message}</p>}
            {!isLoading && !error && resumes.length === 0 && (
                <p className="text-sm text-muted-foreground">No resumes yet. Upload your first one above.</p>
            )}

            <ul className="space-y-3">
                {resumes.map((resume) => {
                    const version = resume.latestVersion;
                    return (
                        <li key={resume._id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-4">
                            <Link to={`/dashboard/resumes/${resume._id}`} className="min-w-0 flex-1 hover:underline">
                                <p className="flex items-center gap-2 truncate text-sm font-medium">
                                    {resume.title}
                                    {resume.isDefault && (
                                        <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">Default</span>
                                    )}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                    {version?.stats?.wordCount ?? 0} words · {version?.detectedSkills?.length ?? 0} skills detected ·{" "}
                                    {new Date(resume.createdAt).toLocaleDateString()}
                                </p>
                            </Link>

                            <div className="flex items-center gap-2">
                                {!resume.isDefault && (
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={update.isPending}
                                        onClick={() => update.mutate({ id: resume._id, data: { isDefault: true } })}
                                    >
                                        <Star size={14} /> Make default
                                    </Button>
                                )}
                                <Button variant="outline" size="sm" disabled={remove.isPending} onClick={() => onDelete(resume)}>
                                    <Trash2 size={14} /> Delete
                                </Button>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}

export default ResumeList;