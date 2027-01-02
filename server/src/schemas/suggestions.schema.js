const { z } = require("zod");

const suggestionsOutputSchema = z.object({
    summary: z.string().trim().min(10).max(400),
    suggestions: z
        .array(
            z.object({
                type: z.enum(["rewrite_bullet", "advice"]),
                original: z.string().trim().max(400),
                suggestion: z.string().trim().min(10).max(500),
                reason: z.string().trim().min(5).max(300)
            })
        )
        .min(1)
        .max(6)
});

module.exports = { suggestionsOutputSchema };