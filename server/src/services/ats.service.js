const { matchSkills, calculateMatchScore } = require("./skillMatching.service");
const { detectSkills } = require("./resumeParser.service");
const { ALIAS_TO_CANONICAL } = require("../data/skillAliases");

// Bump when scoring rules change, so stored/displayed scores stay explainable.
const RULES_VERSION = "ats-v1";

const STRONG_VERBS = new Set([
    "built", "led", "wrote", "ran", "made", "drove", "taught", "designed", "developed", "implemented",
    "created", "architected", "engineered", "launched", "delivered", "optimized", "reduced", "improved",
    "increased", "deployed", "integrated", "automated", "migrated", "refactored", "established",
    "streamlined", "spearheaded", "mentored", "resolved", "secured", "scaled", "authored", "contributed",
    "collaborated", "analyzed", "tested", "maintained", "configured", "managed", "coordinated", "organized",
    "initiated", "owned", "shipped", "won", "achieved", "boosted", "cut", "saved", "revamped"
]);
const WEAK_STARTERS = new Set([
    "responsible", "worked", "helped", "assisted", "involved", "participated", "tasked", "handled", "duties"
]);

const BULLET_GLYPH = /^\s*(?:[•●▪◦‣∙·*►➢]|[–—-](?=\s))\s*/;
const HEADER_LINE = /\||\b(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{4}|\b(?:19|20)\d{2}\s*[-–—]\s*(?:(?:19|20)\d{2}|present|current)\b/i;
const METRIC = /\d+(?:\.\d+)?\s?(?:%|x\b|k\b|ms\b|\+)|[$₹€£]\s?\d|\b\d{2,}\s+(?:users|requests|students|customers|endpoints|records|clients|projects|members|apis?|tests?|screens|pages|components)\b/i;

const wordCount = (text) => text.split(/\s+/).filter(Boolean).length;
const clamp01 = (n) => Math.max(0, Math.min(1, n));
const round2 = (n) => Math.round(n * 100) / 100;

function statusFromScore(score, passAt, warnAt) {
    if (score >= passAt) return "pass";
    if (score >= warnAt) return "warn";
    return "fail";
}

// ---------- 1. Contact ----------
function checkContact(text) {
    const hasEmail = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.test(text);
    const hasPhone = [...text.matchAll(/\+?\d[\d\s().-]{8,}\d/g)].some((m) => {
        const digits = m[0].replace(/\D/g, "").length;
        return digits >= 10 && digits <= 13;
    });
    const hasLinkedIn = /linkedin\.com\/in\//i.test(text);
    const hasGithub = /github\.com\/[\w-]+/i.test(text);

    const score = (hasEmail ? 0.4 : 0) + (hasPhone ? 0.3 : 0) + (hasLinkedIn || hasGithub ? 0.3 : 0);
    const missing = [];
    if (!hasEmail) missing.push("email");
    if (!hasPhone) missing.push("phone number");
    if (!hasLinkedIn && !hasGithub) missing.push("LinkedIn or GitHub link");

    return {
        id: "contact", label: "Contact information", weight: 15,
        score: round2(score),
        status: !hasEmail ? "fail" : statusFromScore(score, 0.7, 0.4),
        message: missing.length ? `Missing: ${missing.join(", ")}.` : "Email, phone and a profile link were found.",
        hint: missing.length ? "Put contact details as plain text at the top, not inside images or icons." : undefined,
        details: { hasEmail, hasPhone, hasLinkedIn, hasGithub }
    };
}

// ---------- 2. Sections ----------
function checkSections(detectedSections) {
    const has = new Set(detectedSections);
    const core = [
        { key: "skills", ok: has.has("skills"), label: "Skills" },
        { key: "education", ok: has.has("education"), label: "Education" },
        { key: "experience", ok: has.has("experience") || has.has("projects"), label: "Experience or Projects" }
    ];
    const missing = core.filter((c) => !c.ok).map((c) => c.label);
    const score = core.filter((c) => c.ok).length / core.length;

    return {
        id: "sections", label: "Standard sections", weight: 25,
        score: round2(score),
        status: missing.length === 0 ? "pass" : missing.length === 1 ? "warn" : "fail",
        message: missing.length ? `Missing or unrecognised: ${missing.join(", ")}.` : "All core sections were recognised.",
        hint: missing.length ? "Use plain, standard headings such as Skills, Education, Experience, Projects." : undefined,
        details: { detectedSections, optionalMissing: has.has("summary") ? [] : ["summary"] }
    };
}

// ---------- 3. Length ----------
function checkLength(words, pageCount) {
    let score, status, message;
    if (words < 250) { score = 0.2; status = "fail"; message = `Only ${words} words — too thin for an ATS to match against.`; }
    else if (words < 350) { score = 0.6; status = "warn"; message = `${words} words — slightly short.`; }
    else if (words <= 800) { score = 1; status = "pass"; message = `${words} words — a good length.`; }
    else if (words <= 1000) { score = 0.6; status = "warn"; message = `${words} words — getting long.`; }
    else { score = 0.2; status = "fail"; message = `${words} words — too long.`; }

    if (pageCount && pageCount > 2 && status === "pass") {
        status = "warn"; score = 0.6; message += ` It runs ${pageCount} pages.`;
    }

    return {
        id: "length", label: "Resume length", weight: 10, score, status, message,
        hint: status === "pass" ? undefined : "Aim for one page (two at most) of focused content.",
        details: { wordCount: words, pageCount: pageCount ?? null }
    };
}

// ---------- 4. Bullet quality ----------
function extractBullets(sectionText) {
    const lines = sectionText.split("\n").map((l) => l.trim()).filter(Boolean);
    const glyphMode = lines.filter((l) => BULLET_GLYPH.test(l)).length >= 3;

    const bullets = [];
    let current = null;

    for (const raw of lines) {
        if (HEADER_LINE.test(raw)) { current = null; continue; } // dates / "Role | Company" lines
        const line = raw.replace(BULLET_GLYPH, "").trim();
        const startsNew = glyphMode ? BULLET_GLYPH.test(raw) : /^[A-Z]/.test(line);

        if (startsNew) {
            bullets.push(line);
            current = bullets.length - 1;
        } else if (current !== null) {
            bullets[current] += " " + line; // wrapped continuation line
        }
    }
    return bullets.filter((b) => wordCount(b) >= 5);
}

const firstWord = (b) => (b.split(/\s+/)[0] || "").toLowerCase().replace(/[^a-z]/g, "");
const hasActionVerb = (b) => {
    const w = firstWord(b);
    if (WEAK_STARTERS.has(w)) return false;
    return STRONG_VERBS.has(w) || /^[a-z]{3,}ed$/.test(w);
};
const shorten = (b) => (b.length > 110 ? b.slice(0, 107) + "..." : b);

function checkBullets(sections) {
    const bullets = extractBullets([sections.experience, sections.projects].filter(Boolean).join("\n"));

    if (bullets.length < 3) {
        return {
            id: "bullets", label: "Bullet quality", weight: 30, score: 0.4, status: "warn",
            message: "Too few bullet points were detected in Experience or Projects.",
            hint: "Describe each role or project with 3–5 bullets starting with an action verb.",
            details: { bulletCount: bullets.length }
        };
    }

    const withVerb = bullets.filter(hasActionVerb);
    const withMetric = bullets.filter((b) => METRIC.test(b));
    const wellSized = bullets.filter((b) => { const n = wordCount(b); return n >= 8 && n <= 30; });

    const verbShare = withVerb.length / bullets.length;
    const metricShare = withMetric.length / bullets.length;
    const sizeShare = wellSized.length / bullets.length;

    // Full marks for metrics once ~30% of bullets carry a measurable result.
    const score = 0.4 * verbShare + 0.4 * clamp01(metricShare / 0.3) + 0.2 * sizeShare;
    const issues = [];
    if (verbShare < 0.8) issues.push(`${bullets.length - withVerb.length} of ${bullets.length} bullets don't start with an action verb`);
    if (metricShare < 0.3) issues.push(`only ${withMetric.length} of ${bullets.length} bullets include a measurable result`);

    return {
        id: "bullets", label: "Bullet quality", weight: 30,
        score: round2(score),
        // A message that lists a problem should never sit next to a PASS.
        status: issues.length && score >= 0.75 ? "warn" : statusFromScore(score, 0.75, 0.5),
        message: issues.length ? `${issues.join("; ")}.` : "Bullets are action-led and include measurable results.",
        hint: issues.length ? "Start with a verb (Built, Reduced, Led) and add numbers: %, time saved, users, requests." : undefined,
        details: {
            bulletCount: bullets.length,
            withActionVerb: withVerb.length,
            withMetric: withMetric.length,
            wellSized: wellSized.length,
            weakStartExamples: bullets.filter((b) => !hasActionVerb(b)).slice(0, 3).map(shorten)
        }
    };
}

// ---------- 5. Extraction health ----------
function checkExtractionHealth(text, detectedSections) {
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const shortShare = lines.length ? lines.filter((l) => wordCount(l) <= 2).length / lines.length : 1;
    const issues = [];

    if ((text.match(/\uFFFD/g) || []).length > 0) issues.push("unreadable characters were found");
    if (shortShare > 0.6) issues.push("many very short lines, which suggests columns or tables were split apart");
    if (detectedSections.length < 2) issues.push("fewer than two standard sections were recognised");

    const score = clamp01(1 - 0.34 * issues.length);
    return {
        id: "extraction", label: "Text readability", weight: 10,
        score: round2(score),
        status: issues.length === 0 ? "pass" : issues.length === 1 ? "warn" : "fail",
        message: issues.length ? `An ATS may misread this file: ${issues.join("; ")}.` : "Text extracts cleanly from the PDF.",
        hint: issues.length ? "Prefer a single-column layout, real text (not images), and standard fonts." : undefined,
        details: { shortLineShare: round2(shortShare) }
    };
}

// ---------- 6. Skill evidence (informational, not scored) ----------
function checkSkillEvidence(sections) {
    const listed = detectSkills(sections.skills || "", sections.skills || "");
    const evidenceText = [sections.experience, sections.projects].filter(Boolean).join("\n");
    const evidenced = new Set(detectSkills(evidenceText, ""));
    const unevidenced = listed.filter((s) => !evidenced.has(s));
    const flagged = listed.length >= 4 && unevidenced.length / listed.length > 0.5;

    return {
        id: "skillEvidence", label: "Skills backed by experience", weight: 0,
        score: listed.length ? round2(1 - unevidenced.length / listed.length) : 1,
        status: flagged ? "warn" : "pass",
        message: flagged
            ? `${unevidenced.length} of ${listed.length} listed skills never appear in Experience or Projects.`
            : "Listed skills are supported by your experience or projects.",
        hint: flagged ? "Mention each key skill in a bullet that shows where you used it." : undefined,
        details: { unevidencedSkills: unevidenced }
    };
}

// ---------- 7. Job keyword coverage ----------
const PREFERRED_MARKER = /\b(?:preferred|nice[- ]to[- ]have|good to have|bonus|desirable|is a plus|are a plus)\b/i;

// Job posts list skills as "Node.js, Express, MongoDB". In a list like that, a bare word such as
// "Express" or "Go" clearly means the technology, so ambiguous aliases are safe to accept there.
function detectListedSkills(text) {
    const found = new Set();

    for (const line of text.split("\n")) {
        const body = line.includes(":") ? line.slice(line.indexOf(":") + 1) : line;
        const items = body
            .split(/[,;|•·/]/)
            .map((item) => item.replace(/[^a-z0-9+#. ]/gi, " ").replace(/\s+/g, " ").trim().toLowerCase())
            .filter(Boolean);

        if (items.length < 3) continue;

        for (const item of items) {
            const canonical = ALIAS_TO_CANONICAL.get(item);
            if (canonical) found.add(canonical);
        }
    }
    return [...found];
}

const skillsInZone = (zone) => [...new Set([...detectSkills(zone, ""), ...detectListedSkills(zone)])].sort();

function extractJobSkills(jobDescription) {
    const idx = jobDescription.search(PREFERRED_MARKER);
    const requiredZone = idx === -1 ? jobDescription : jobDescription.slice(0, idx);
    const preferredZone = idx === -1 ? "" : jobDescription.slice(idx);

    const requiredSkills = skillsInZone(requiredZone);
    const requiredSet = new Set(requiredSkills);
    const preferredSkills = skillsInZone(preferredZone).filter((s) => !requiredSet.has(s));
    return { requiredSkills, preferredSkills };
}

function checkKeywords(resumeSkills, job) {
    const hasStoredSkills = Boolean(job.requiredSkills?.length || job.preferredSkills?.length);
    const { requiredSkills, preferredSkills } = hasStoredSkills
        ? { requiredSkills: job.requiredSkills || [], preferredSkills: job.preferredSkills || [] }
        : extractJobSkills(job.description);

    if (requiredSkills.length + preferredSkills.length === 0) {
        return {
            id: "keywords", label: "Job keyword coverage", weight: 0, score: 0, status: "warn",
            message: "No recognisable skills were found in the job description, so coverage can't be scored.",
            hint: "Paste the full job description including the requirements section."
        };
    }

    const required = matchSkills(resumeSkills, requiredSkills);
    const preferred = matchSkills(resumeSkills, preferredSkills);
    const coverage = calculateMatchScore({ requiredSkills, preferredSkills }, resumeSkills) / 100;

    return {
        id: "keywords", label: "Job keyword coverage", weight: 30,
        score: round2(coverage),
        status: statusFromScore(coverage, 0.7, 0.4),
        message: `${required.matched.length} of ${requiredSkills.length} required and ${preferred.matched.length} of ${preferredSkills.length} preferred skills found.`,
        hint: required.missing.length ? `Add evidence for: ${required.missing.slice(0, 5).join(", ")} — only if you genuinely have it.` : undefined,
        details: {
            requiredMatched: required.matched, requiredMissing: required.missing,
            preferredMatched: preferred.matched, preferredMissing: preferred.missing
        }
    };
}

// ---------- 8. Job title alignment ----------
const TITLE_STOPWORDS = new Set(["and", "the", "for", "with", "senior", "junior", "lead", "intern"]);

function checkTitle(text, jobTitle) {
    const tokens = jobTitle.toLowerCase().split(/[^a-z+#.]+/).filter((t) => t.length > 2 && !TITLE_STOPWORDS.has(t));
    if (tokens.length === 0) return null;

    const lower = text.toLowerCase();
    const found = tokens.filter((t) => lower.includes(t));
    const share = found.length / tokens.length;

    return {
        id: "title", label: "Job title alignment", weight: 5,
        score: round2(share),
        status: statusFromScore(share, 0.8, 0.5),
        message: `${found.length} of ${tokens.length} words from "${jobTitle}" appear in your resume.`,
        hint: share < 0.8 ? "If it's accurate, reflect the target role's wording in your summary or headline." : undefined,
        details: { missingTitleWords: tokens.filter((t) => !found.includes(t)) }
    };
}

// ---------- Orchestrator ----------
function analyzeResumeAts({ version, job = null }) {
    const text = version.rawText || "";
    const sections = version.sections || {};
    const detectedSections = version.detectedSections || [];

    const checks = [
        checkContact(text),
        checkSections(detectedSections),
        checkLength(version.stats?.wordCount ?? wordCount(text), version.stats?.pageCount),
        checkBullets(sections),
        checkExtractionHealth(text, detectedSections),
        checkSkillEvidence(sections)
    ];

    if (job?.description) checks.push(checkKeywords(version.detectedSkills || [], job));
    if (job?.title) {
        const titleCheck = checkTitle(text, job.title);
        if (titleCheck) checks.push(titleCheck);
    }

    const scored = checks.filter((c) => c.weight > 0);
    const totalWeight = scored.reduce((sum, c) => sum + c.weight, 0);
    const earned = scored.reduce((sum, c) => sum + c.score * c.weight, 0);

    return {
        rulesVersion: RULES_VERSION,
        score: totalWeight ? Math.round((earned / totalWeight) * 100) : 0,
        summary: {
            passed: checks.filter((c) => c.status === "pass").length,
            warnings: checks.filter((c) => c.status === "warn").length,
            failed: checks.filter((c) => c.status === "fail").length
        },
        checks
    };
}

module.exports = { 
    analyzeResumeAts, 
    extractJobSkills, 
    RULES_VERSION 
};