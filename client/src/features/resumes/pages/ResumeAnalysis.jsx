import { Link } from "react-router-dom";
import { useResumes } from "../hooks/useResumes";
import AtsPanel from "../components/AtsPanel";
import { useState } from "react";

const fieldClass = "w-full rounded-lg border bg-background px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-ring";

function ResumeAnalysis() {

    const { data: resumes = [], isLoading, error } = useResumes();
    const [selectedId, setSelectedId] = useState("");

    const activeId =
        (selectedId && resumes.some((r) => r._id === selectedId) ? selectedId : "") ||
        resumes.find((r) => r.isDefault)?._id ||
        resumes[0]?._id ||
        "";

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6">
        <section className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight">Resume Analysis</h1>
            <p className="text-sm text-muted-foreground">
                Check a resume's ATS readiness, optionally against a job description.
            </p>
        </section>

        {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}
        {error && <p className="text-sm text-destructive">{error.message}</p>}

        {!isLoading && !error && resumes.length === 0 && (
            <p className="text-sm text-muted-foreground">
                You need a resume first.{" "}
                <Link to="/dashboard/resumes" className="underline">Upload one</Link>.
            </p>
        )}

        {resumes.length > 0 && (
            <>
                <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2">
                        <label className="text-sm font-medium">Resume</label>
                        {activeId && (
                            <Link to={`/dashboard/resumes/${activeId}`} className="text-xs text-muted-foreground hover:underline">
                                View parsed resume
                            </Link>
                        )}
                    </div>
                    <select value={activeId} onChange={(e) => setSelectedId(e.target.value)} className={fieldClass}>
                        {resumes.map((r) => (
                            <option key={r._id} value={r._id}>
                                {r.title}{r.isDefault ? " (default)" : ""}
                            </option>
                        ))}
                    </select>
                </div>

                {/* key resets the panel's inputs and result when the resume changes */}
                <AtsPanel key={activeId} resumeId={activeId} />
            </>
        )}
    </div>
  );
}

export default ResumeAnalysis