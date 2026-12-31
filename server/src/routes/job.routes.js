const express = require('express');
const authMiddleware = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const controller = require('../controllers/job.controller');
const { idParamSchema } = require('../schemas/common.schema');
const { createJobSchema, updateJobSchema, listJobsQuerySchema } = require('../schemas/job.schema');


const jobRouter = express.Router();

jobRouter.use(authMiddleware);

jobRouter.post("/", validate(createJobSchema), controller.createJobController);
jobRouter.get("/", validate(listJobsQuerySchema, "query"), controller.listJobsController);
jobRouter.get("/:id", validate(idParamSchema, "params"), controller.getJobController);
jobRouter.patch("/:id", validate(idParamSchema, "params"), validate(updateJobSchema), controller.updateJobController);
jobRouter.delete("/:id", validate(idParamSchema, "params"), controller.deleteJobController);


module.exports = jobRouter;
