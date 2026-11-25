const { parseResumeText } = require("../src/services/resumeParser.service");
const { analyzeResumeAts } = require("../src/services/ats.service");

const GOOD = `Jane Doe
jane@example.com | +91 98765 43210 | github.com/jane | linkedin.com/in/jane

SUMMARY
Backend developer focused on Node.js and MongoDB.

Experience
Backend Intern | Acme Corp | Jun 2024 – Aug 2024
• Built REST APIs with Node.js and Express serving 5000 users daily
• Reduced average response time by 40% by adding MongoDB indexes
• Deployed services on AWS and automated releases with Docker and GitHub Actions
• Collaborated with a team of 4 engineers to ship features every sprint

Projects
Pathway | Career platform
• Designed a JWT authentication flow with refresh tokens and token revocation
• Implemented a deterministic skill matching engine covering 150 skills
• Created a React dashboard with Tailwind CSS and Redux Toolkit

Education
B.Tech CSE, DYP University, 2021 – 2025

Technical Skills
JavaScript, Python, React, Node.js, Express, MongoDB, AWS, Docker, Git ` + "word ".repeat(260);

const POOR = `John
Skills
Microsoft Word
Work
Responsible for helping the team with various tasks and duties around the office daily
Worked on many things with different people at the company`;

const JD = `We are hiring a Backend Developer.
Requirements: Node.js, Express, MongoDB, Kubernetes, TypeScript, REST APIs
Nice to have: Docker, AWS, Redis`;

function run(name, text, job) {
    const parsed = parseResumeText(text);
    const version = { rawText: text, ...parsed, stats: { ...parsed.stats, pageCount: 1 } };
    const r = analyzeResumeAts({ version, job });
    console.log(`\n=== ${name} -> score ${r.score}  ${JSON.stringify(r.summary)}`);
    for (const c of r.checks) console.log(`  [${c.status.toUpperCase().padEnd(4)}] ${c.id.padEnd(13)} ${c.message}`);
}

run("GOOD resume, no job", GOOD, null);
run("GOOD resume + JD", GOOD, { description: JD, title: "Backend Developer" });
run("POOR resume + JD", POOR, { description: JD, title: "Backend Developer" });