const PROMPT_VERSION = "suggestions-v1";

function analysisSuggestionsPrompt({ jobTitle, company, gaps, resumeText }) {
    return `
You are a resume coach. Improve the wording of the candidate's resume for the target job.

RULES (strict):
- Use ONLY facts found in RESUME TEXT. Never invent skills, tools, employers, projects, results or numbers.
- "rewrite_bullet": choose an existing bullet, copy it EXACTLY into "original", and give a clearer rewrite in "suggestion": start with a strong action verb and keep it concise. Do not add any skill, tool or number that is not in the original bullet. If a metric would help but is not in the original, write [add metric] instead of a number.
- "advice": short guidance for the user, for example where they could honestly add evidence for a missing skill IF they really have it. Never state or imply they have a skill they do not. Leave "original" empty.
- Give 3 to 5 suggestions in total, with at least 2 "rewrite_bullet" if the resume has bullets. Each suggestion under 60 words.

Return ONLY a JSON object:
{"summary": string, "suggestions": [{"type": "rewrite_bullet" | "advice", "original": string, "suggestion": string, "reason": string}]}

TARGET JOB: ${jobTitle} at ${company}
MISSING SKILLS (context only, do not claim them): ${gaps.length ? gaps.join(", ") : "none"}

RESUME TEXT:
${resumeText}
`;
}

module.exports = { analysisSuggestionsPrompt, PROMPT_VERSION };