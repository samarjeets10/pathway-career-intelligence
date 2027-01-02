const { detectSkills } = require("./resumeParser.service");

const norm = (text) => String(text || "").toLowerCase().replace(/\s+/g, " ").trim();
const numbersIn = (text) => String(text || "").replace(/\[[^\]]*\]/g, "").match(/\d+(?:\.\d+)?/g) || [];

function guardSuggestions({ suggestions, resumeText }) {
    const haystack = norm(resumeText);
    const accepted = [];
    const rejected = [];

    for (const item of suggestions) {
        if (item.type !== "rewrite_bullet") {
            accepted.push(item);
            continue;
        }

        if (!item.original || !haystack.includes(norm(item.original))) {
            rejected.push({ item, reason: "original bullet not found in resume" });
            continue;
        }

        const originalNumbers = new Set(numbersIn(item.original));
        if (numbersIn(item.suggestion).some((n) => !originalNumbers.has(n))) {
            rejected.push({ item, reason: "introduces a number not in the original" });
            continue;
        }

        const originalSkills = new Set(detectSkills(item.original, item.original));
        const addedSkills = detectSkills(item.suggestion, item.suggestion).filter((s) => !originalSkills.has(s));
        if (addedSkills.length) {
            rejected.push({ item, reason: `introduces skills not in the original: ${addedSkills.join(", ")}` });
            continue;
        }

        accepted.push(item);
    }

    return { accepted, rejected };
}

module.exports = { guardSuggestions };