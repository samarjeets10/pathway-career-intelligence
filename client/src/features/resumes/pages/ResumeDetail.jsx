import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useResume } from "../hooks/useResumes";
import AtsPanel from "../components/AtsPanel";
import Chip from "../components/Chip";


function ResumeDetail() {
    const { id } = useParams();
    const { data: resume, isLoading, error } = useResume(id);
    const version = resume?.latestVersion;

    return (
        <div className="mx-auto w-full max-w-4xl space-y-6">
            <Link to="/dashboard/resumes" className="flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
                <ArrowLeft size={16} /> All resumes
            </Link>

            {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
            {error && <p className="text-sm text-destructive">{error.message}</p>}

            {resume && (
                <>
                    <section className="space-y-2">
                        <h1 className="flex items-center gap-3 text-3xl font-semibold tracking-tight">
                            {resume.title}
                            {resume.isDefault && (
                                <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">Default</span>
                            )}
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Version {version?.versionNumber} · {version?.stats?.wordCount ?? 0} words
                            {version?.stats?.pageCount ? ` · ${version.stats.pageCount} page(s)` : ""} ·{" "}
                            {version?.file?.originalName}
                        </p>
                    </section>

                    <section className="space-y-4 rounded-xl border bg-card p-5">
                        <div className="space-y-2">
                            <h2 className="text-lg font-semibold">Detected skills</h2>
                            {version?.detectedSkills?.length ? (
                                <div className="flex flex-wrap gap-1.5">
                                    {version.detectedSkills.map((s) => <Chip key={s}>{s}</Chip>)}
                                </div>
                            ) : (
                                <p className="text-sm text-muted-foreground">No known skills were detected.</p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <h2 className="text-lg font-semibold">Sections found</h2>
                            <div className="flex flex-wrap gap-1.5">
                                {version?.detectedSections?.map((s) => <Chip key={s} tone="good">{s}</Chip>)}
                            </div>
                        </div>

                        <details className="text-sm">
                            <summary className="cursor-pointer text-muted-foreground">View extracted text</summary>
                            <pre className="mt-2 max-h-80 overflow-auto whitespace-pre-wrap rounded-lg border bg-background p-3 text-xs">
                                {version?.rawText}
                            </pre>
                        </details>
                    </section>

                    <AtsPanel resumeId={resume._id} />
                </>
            )}
        </div>
    );
}

export default ResumeDetail;