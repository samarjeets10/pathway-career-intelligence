const mongoose = require("mongoose");

const gapSchema = new mongoose.Schema(
    {
        skill: {
            type: String,
            required: true
        },

        type: {
            type: String,
            enum: ["required", "preferred"],
            required: true
        },

        severity: {
            type: String,
            enum: ["high", "medium", "low"],
            required: true
        }
    }, {
    _id: false
}
);


const jobAnalysisSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "users",
            required: true
        },

        // What was compared. The version is immutable; the job can change later, so we snapshot it too.
        resume: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Resume",
            required: true
        },

        resumeVersion: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ResumeVersion",
            required: true
        },

        job: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Job",
            required: true
        },

        resumeTitle: {
            type: String,
            required: true
        },

        resumeVersionNumber: {
            type: Number,
            required: true
        },

        jobSnapshot: {
            title: {
                type: String,
                required: true
            },

            company: {
                type: String,
                required: true
            },

            requiredSkills: {
                type: [String],
                default: []
            },

            preferredSkills: {
                type: [String],
                default: []
            }
        },

        // Deterministic skill match
        matchScore: {
            type: Number,
            required: true,
            min: 0,
            max: 100
        },

        requiredMatched: {
            type: [String],
            default: []
        },

        requiredMissing: {
            type: [String],
            default: []
        },

        preferredMatched: {
            type: [String],
            default: []
        },

        preferredMissing: {
            type: [String],
            default: []
        },

        gaps: {
            type: [gapSchema],
            default: []
        },

        // Deterministic ATS result (our own output, so stored as produced)
        ats: {
            rulesVersion: String,
            score: { type: Number, min: 0, max: 100 },
            summary: { passed: Number, warnings: Number, failed: Number },
            checks: { type: [mongoose.Schema.Types.Mixed], default: [] }
        },

        engine: { match: String, ats: String },

        // AI suggestions, validated by suggestionGuard before being stored
        suggestions: {
            summary: String,
            items: [
                {
                    _id: false,
                    type: { type: String, enum: ["rewrite_bullet", "advice"] },
                    original: String,
                    suggestion: String,
                    reason: String
                }
            ],
            rejectedCount: Number,
            generatedAt: Date,
            model: String,
            promptVersion: String,
            totalTokens: Number,
            durationMs: Number
        }
    },
    { timestamps: true }
);

jobAnalysisSchema.index({ user: 1, createdAt: -1 });
jobAnalysisSchema.index({ user: 1, job: 1, createdAt: -1 });
jobAnalysisSchema.index({ user: 1, resume: 1, createdAt: -1 });

module.exports = mongoose.model("JobAnalysis", jobAnalysisSchema);


