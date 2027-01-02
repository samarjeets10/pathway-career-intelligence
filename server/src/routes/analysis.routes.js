const express = require("express");
const authMiddleware = require("../middlewares/auth.middleware");
const validate = require("../middlewares/validate.middleware");
const controller = require("../controllers/analysis.controller");
const { idParamSchema } = require("../schemas/common.schema");
const { createAnalysisSchema, listAnalysesQuerySchema } = require("../schemas/analysis.schema");

const analysisRouter = express.Router();

analysisRouter.use(authMiddleware);

analysisRouter.post("/", validate(createAnalysisSchema), controller.createAnalysisController);
analysisRouter.get("/", validate(listAnalysesQuerySchema, "query"), controller.listAnalysesController);
analysisRouter.get("/:id", validate(idParamSchema, "params"), controller.getAnalysisController);
analysisRouter.post("/:id/suggestions", validate(idParamSchema, "params"), controller.generateSuggestionsController);
analysisRouter.delete("/:id", validate(idParamSchema, "params"), controller.deleteAnalysisController);

module.exports = analysisRouter;