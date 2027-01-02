const apiResponse = require("../utils/apiResponse");
const analysisService = require('../services/analysis.service');

async function createAnalysisController(req, res) {
    const analysis = await analysisService.createAnalysis(req.user._id, req.body);
    res.status(201).json(new apiResponse(201, analysis, "Analysis Created successfully."));
}

async function listAnalysesController(req, res) {
    const data = await analysisService.listAnalyses(req.user._id, req.validatedQuery);
    res.status(200).json(new apiResponse(200, data, "Analyses fetched successfully."));
}

async function getAnalysisController(req, res) {
    const analysis = await analysisService.getAnalysis(req.user._id, req.params.id);
    res.status(200).json(new apiResponse(200, analysis, "Analysis fetched successfully."));
}

async function deleteAnalysisController(req, res) {
    await analysisService.deleteAnalysis(req.user._id, req.params.id);
    res.status(200).json(new apiResponse(200, null, "Analysis deleted successfully."));
}

async function generateSuggestionsController(req, res) {
    const suggestions = await analysisService.generateSuggestions(req.user._id, req.params.id);
    res.status(200).json(new apiResponse(200, suggestions, "Suggestions generated successfully."));
}

module.exports = {
    createAnalysisController,
    listAnalysesController,
    getAnalysisController,
    deleteAnalysisController,
    generateSuggestionsController,
};