const apiResponse = require("../utils/apiResponse");
const jobService = require("../services/job.service");

async function createJobController(req, res) {
    const job = await jobService.createJob(req.user._id, req.body);
    res.status(201).json(new apiResponse(201, job, "Job saved successfully."));
}

async function listJobsController(req, res) {
    const data = await jobService.listJobs(req.user._id, req.validatedQuery);
    res.status(200).json(new apiResponse(200, data, "Jobs fetched successfully."));
}

async function getJobController(req, res) {
    const job = await jobService.getJob(req.user._id, req.params.id);
    res.status(200).json(new apiResponse(200, job, "Job fetched successfully."));
}

async function updateJobController(req, res) {
    const job = await jobService.updateJob(req.user._id, req.params.id, req.body);
    res.status(200).json(new apiResponse(200, job, "Job updated successfully."));
}

async function deleteJobController(req, res) {
    await jobService.deleteJob(req.user._id, req.params.id);
    res.status(200).json(new apiResponse(200, null, "Job deleted successfully."));
}

module.exports = {
    createJobController,
    listJobsController,
    getJobController,
    updateJobController,
    deleteJobController
};