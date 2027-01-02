const JobAnalysis = require("../models/jobAnalysis.model");
const apiError = require("../utils/apiError");
const { matchSkills, calculateMatchScore } = require("./skillMatching.service");
const { analyzeResumeAts } = require("./ats.service");
const { getResumeForAnalysis } = require("./resume.service");
const { getJob } = require("./job.service");
const ResumeVersion = require("../models/resumeVersion.model");
const { generateStructured } = require("./structuredAI.service");
const { guardSuggestions } = require("./suggestionGuard.service");
const { suggestionsOutputSchema } = require("../schemas/suggestions.schema");
const { analysisSuggestionsPrompt, PROMPT_VERSION } = require("../prompts/analysisSuggestions.prompt");

const MATCH_ENGINE_VERSION = "match-v1";
const MAX_ANALYSES_PER_USER = 500;

const SUGGESTION_COOLDOWN_MS = 30 * 1000;
const MAX_PROMPT_RESUME_CHARS = 3500; 

// Pure and deterministic: same resume version + same job skills always give the same result.
function computeAnalysis({ version, job }) {
    const resumeSkills = version.detectedSkills || [];
    const requiredSkills = job.requiredSkills || [];
    const preferredSkills = job.preferredSkills || [];

    const required = matchSkills(resumeSkills, requiredSkills);
    const preferred = matchSkills(resumeSkills, preferredSkills);
    const matchScore = calculateMatchScore({ requiredSkills, preferredSkills }, resumeSkills);

    // Severity comes from rules, not from the AI: a missing required skill is a high gap.
    const gaps = [
        ...required.missing.map((skill) => ({ skill, type: "required", severity: "high" })),
        ...preferred.missing.map((skill) => ({ skill, type: "preferred", severity: "low" }))
    ];

    const ats = analyzeResumeAts({
        version,
        job: { title: job.title, description: job.description, requiredSkills, preferredSkills }
    });

    return {
        matchScore,
        requiredMatched: required.matched,
        requiredMissing: required.missing,
        preferredMatched: preferred.matched,
        preferredMissing: preferred.missing,
        gaps,
        ats,
        engine: { match: MATCH_ENGINE_VERSION, ats: ats.rulesVersion }
    };
}

async function createAnalysis(userId, { resumeId, jobId }) {
    const count = await JobAnalysis.countDocuments({ user: userId });
    if (count >= MAX_ANALYSES_PER_USER) {
        throw new apiError(409, `You can keep up to ${MAX_ANALYSES_PER_USER} analyses. Delete some first.`);
    }

    // Both lookups are scoped to the user, so someone else's ids look like they don't exist.
    const { resume, version } = await getResumeForAnalysis(userId, resumeId);
    const job = await getJob(userId, jobId);

    if (!job.requiredSkills?.length && !job.preferredSkills?.length) {
        throw new apiError(422, "This job has no skills to match. Edit the job and add skills or a fuller description.");
    }

    const result = computeAnalysis({ version, job });

    return JobAnalysis.create({
        user: userId,
        resume: resume._id,
        resumeVersion: version._id,
        job: job._id,
        resumeTitle: resume.title,
        resumeVersionNumber: version.versionNumber,
        jobSnapshot: {
            title: job.title,
            company: job.company,
            requiredSkills: job.requiredSkills,
            preferredSkills: job.preferredSkills
        },
        ...result
    });
}

async function listAnalyses(userId, { resumeId, jobId, page, limit }) {
    const filter = {
        user: userId,
        ...(resumeId && { resume: resumeId }),
        ...(jobId && { job: jobId })
    };

    const [items, total] = await Promise.all([
        JobAnalysis.find(filter)
            .select("resume job resumeTitle resumeVersionNumber jobSnapshot.title jobSnapshot.company matchScore ats.score createdAt")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
        JobAnalysis.countDocuments(filter)
    ]);

    return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

async function getAnalysis(userId, analysisId) {
    const analysis = await JobAnalysis.findOne({ _id: analysisId, user: userId }).lean();
    if (!analysis) throw new apiError(404, "Analysis not found.");
    return analysis;
}

async function deleteAnalysis(userId, analysisId) {
    const analysis = await JobAnalysis.findOneAndDelete({ _id: analysisId, user: userId });
    if (!analysis) throw new apiError(404, "Analysis not found.");
}

async function generateSuggestions(userId, analysisId) {
    const analysis = await JobAnalysis.findOne({ _id: analysisId, user: userId });
    if (!analysis) throw new apiError(404, "Analysis not found.");

    const last = analysis.suggestions?.generatedAt;
    if (last && Date.now() - last.getTime() < SUGGESTION_COOLDOWN_MS) {
        throw new apiError(429, "Suggestions were just generated. Please wait a moment before regenerating.");
    }

    const version = await ResumeVersion.findOne({ _id: analysis.resumeVersion, user: userId })
        .select("+rawText sections")
        .lean();
    if (!version) throw new apiError(404, "Resume version not found.");

    // Experience and projects are where rewrites matter, and they keep the prompt small.
    const focus = [version.sections?.experience, version.sections?.projects].filter(Boolean).join("\n");
    const resumeText = (focus || version.rawText).slice(0, MAX_PROMPT_RESUME_CHARS);

    const { data, meta } = await generateStructured({
        system: "You are a careful resume coach. You never invent facts. Return valid JSON only.",
        prompt: analysisSuggestionsPrompt({
            jobTitle: analysis.jobSnapshot.title,
            company: analysis.jobSnapshot.company,
            gaps: analysis.gaps.slice(0, 8).map((g) => g.skill),
            resumeText
        }),
        zodSchema: suggestionsOutputSchema,
        maxTokens: 1500,
        purpose: "analysis-suggestions",
        retries: 1
    });

    // The guard checks against the full resume text, not the truncated prompt.
    const { accepted, rejected } = guardSuggestions({ suggestions: data.suggestions, resumeText: version.rawText });
    if (accepted.length === 0) {
        throw new apiError(502, "The AI suggestions did not pass our accuracy checks. Please try again.");
    }

    analysis.suggestions = {
        summary: data.summary,
        items: accepted,
        rejectedCount: rejected.length,
        generatedAt: new Date(),
        model: meta.model,
        promptVersion: PROMPT_VERSION,
        totalTokens: meta.usage?.total_tokens,
        durationMs: meta.durationMs
    };
    await analysis.save();

    return analysis.suggestions;
}

module.exports = { computeAnalysis, createAnalysis, listAnalyses, getAnalysis, deleteAnalysis, generateSuggestions };