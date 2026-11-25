const mongoose = require("mongoose");

const JOB_STATUSES = ["saved", "applied", "interviewing", "offer", "rejected", "archived"];
const EMPLOYMENT_TYPES = ["full-time", "part-time", "internship", "contract", "freelance", "other"];

const jobSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "users",
            required: true
        },

        title: { 
            type: String, 
            required: true, 
            trim: true, 
            maxlength: 120 
        },

        company: { 
            type: String, 
            required: true, 
            trim: true, 
            maxlength: 120 
        },

        location: { 
            type: String, 
            trim: true, 
            maxlength: 120 
        },

        employmentType: { 
            type: String, 
            enum: EMPLOYMENT_TYPES, 
            default: "full-time" 

        },
        
        description: { 
            type: String, 
            required: true, 
            maxlength: 15000 
        },

        sourceUrl: { 
            type: String, 
            trim: true, 
            maxlength: 500 
        },

        requiredSkills: { type: [String], default: [] },
        preferredSkills: { type: [String], default: [] },

        status: { type: String, enum: JOB_STATUSES, default: "saved" },
        notes: { type: String, trim: true, maxlength: 2000 }
    },

    { timestamps: true }
);


jobSchema.index({ user: 1, createdAt: -1 });
jobSchema.index({ user: 1, status: 1, createdAt: -1 });

const jobModel = mongoose.model("Job", jobSchema);

module.exports = {
    jobModel,
    JOB_STATUSES,
    EMPLOYMENT_TYPES
}
