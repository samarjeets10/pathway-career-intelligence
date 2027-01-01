import { api, getErrorMessage } from "../../../lib/axios"

async function request(promise) {
    try {
        const { data } = await promise;
        return data.data;
    } catch (error) {
        throw new Error(getErrorMessage(error), { cause: error });
    }
}

export const featchAnalyses = (params) => request(api.get("/api/analysis", { params }));
export const fetchAnalysis = (id) => request(api.get(`/api/analysis/${id}`));
export const createAnalysis = (body) => request(api.post("/api/analysis", body));
export const deleteAnalysis = (id) => request(api.delete(`/api/analysis/${id}`));