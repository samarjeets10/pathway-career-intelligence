const { jobModel: Job } = require("../models/job.model");
const apiError = require("../utils/apiError");
const { normalizeSkillList } = require("./skillMatching.service");
const { extractJobSkills } = require("./ats.service");
const JobAnalysis = require("../models/jobAnalysis.model");

const MAX_JOBS_PER_USER = 200;

async function createJob(userId, data) {
    const count = await Job.countDocuments({ user: userId });
    if (count >= MAX_JOBS_PER_USER) {
        throw new apiError(409, `You can save up to ${MAX_JOBS_PER_USER} jobs. Delete some first.`);
    }

    const derived = extractJobSkills(data.description);

    return Job.create({
        ...data,
        user: userId,
        requiredSkills: data.requiredSkills ? normalizeSkillList(data.requiredSkills) : derived.requiredSkills,
        preferredSkills: data.preferredSkills ? normalizeSkillList(data.preferredSkills) : derived.preferredSkills
    });
}

async function listJobs(userId, { status, page, limit }) {
    const filter = { user: userId, ...(status && { status }) };

    const [items, total] = await Promise.all([
        Job.find(filter)
            .select("-description -notes")
            .sort({ createdAt: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
        Job.countDocuments(filter)
    ]);

    return { items, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

async function getJob(userId, jobId) {
    const job = await Job.findOne({ _id: jobId, user: userId }).lean();
    if (!job) throw new apiError(404, "Job not found.");
    return job;
}

async function updateJob(userId, jobId, updates) {
    const job = await Job.findOne({ _id: jobId, user: userId });
    if (!job) throw new apiError(404, "Job not found.");

    const { requiredSkills, preferredSkills, ...rest } = updates;
    const descriptionChanged = rest.description !== undefined && rest.description !== job.description;

    Object.assign(job, rest);

    if (requiredSkills || preferredSkills || descriptionChanged) {
        const derived = descriptionChanged ? extractJobSkills(job.description) : null;

        if (requiredSkills) job.requiredSkills = normalizeSkillList(requiredSkills);
        else if (derived) job.requiredSkills = derived.requiredSkills;

        if (preferredSkills) job.preferredSkills = normalizeSkillList(preferredSkills);
        else if (derived) job.preferredSkills = derived.preferredSkills;
    }

    await job.save();
    return job;
}

async function deleteJob(userId, jobId) {
    const job = await Job.findOneAndDelete({ _id: jobId, user: userId });
    if (!job) throw new apiError(404, "Job not found.");

    await JobAnalysis.deleteMany({ job: job._id, user: userId });
}

module.exports = { 
    createJob, 
    listJobs, 
    getJob, 
    updateJob, 
    deleteJob 
};