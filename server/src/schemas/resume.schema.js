const { z } = require('zod');
const { objectId, idParamSchema } = require('./common.schema');

const createResumeSchema = z.object({
    title: z.string().trim().min(1, "Title is required.").max(80, "Title must be 80 characters or less.")
});

const updateResumeSchema = z
    .object({
        title: z.string().trim().min(1).max(80).optional(),
        // Only "make this the default" is allowed. To change the default, set another resume.
        isDefault: z.literal(true).optional()
    }).refine((value) => value.title !== undefined || value.isDefault !== undefined, {
        message: "Nothing to update."
});

const atsRequestSchema = z.object({
        jobId: objectId.optional(),
        jobDescription: z.string().trim().max(15000, "Job description is too long.").optional(),
        jobTitle: z.string().trim().max(120).optional()
    })
    .refine((value) => !(value.jobId && value.jobDescription), {
        message: "Send either jobId or jobDescription, not both."
    }
);


module.exports = {
    idParamSchema,
    createResumeSchema,
    updateResumeSchema,
    atsRequestSchema
}