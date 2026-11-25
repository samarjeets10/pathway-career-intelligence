const { z } = require('zod');

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id.");
const idParamSchema = z.object({ id: objectId });

module.exports = { ObjectId, idParamSchema};