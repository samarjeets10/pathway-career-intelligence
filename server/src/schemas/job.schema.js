const { z } = require("zod");
const { JOB_STATUSES, EMPLOYMENT_TYPES } = require('../models/job.model');

const skillList = z.array(z.string().trim().min(1).max(50)).max(30);


// Only http(s): a "javascript:" link stored here could become an XSS vector when rendered later.
const httpUrl = z
    .string()
    .trim()
    .max(500)
    .refine((value) => {
        try {
            const url = new URL(value);
            return url.protocol === "http:" || url.protocol === "https:";
        } catch {
            return false;
        }
    }, "Must be a valid http(s) URL.");


const createJobSchema = z.object(
    {
        title: z.string().trim().min(1, "Title is required.").max(120),
        company: z.string().trim().min(1, "Company is required.").max(120),
        location: z.string().trim().max(120).optional(),
        employmentType: z.enum(EMPLOYMENT_TYPES).optional(),
        description: z.string().trim().min(50, "Job description is too short.").max(15000, "Job description is too long."),
        sourceUrl: httpUrl.optional(),
        status: z.enum(JOB_STATUSES).optional(),
        notes: z.string().trim().max(2000).optional(),
        requiredSkills: skillList.optional(),
        preferredSkills: skillList.optional()
});


const updateJobSchema = createJobSchema.partial().refine((value) => Object.keys(value).length > 0, { message: "Nothing to update."});

const listJobsQuerySchema = z.object({
    status: z.enum(JOB_STATUSES).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20)
});


module.exports = { 
    createJobSchema, 
    updateJobSchema, 
    listJobsQuerySchema 
};



