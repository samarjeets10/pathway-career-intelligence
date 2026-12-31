const { z } = require("zod");
const { objectId } = require("./common.schema");

const createAnalysisSchema = z.object({
    resumeId: objectId,
    jobId: objectId
});

const listAnalysesQuerySchema = z.object({
    resumeId: objectId.optional(),
    jobId: objectId.optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(50).default(20)
});

module.exports = { createAnalysisSchema, listAnalysesQuerySchema };