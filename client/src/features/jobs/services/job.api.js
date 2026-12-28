import { api, getErrorMessage } from "../../../lib/axios";

async function request(promise) {
    try {
        const { data } = await promise;
        return data.data;
    } catch (error) {
        throw new Error(getErrorMessage(error), { cause: error });
    }
}

export const fetchJobs = (params) => request(api.get("/api/jobs", { params }));
export const fetchJob = (id) => request(api.get(`/api/jobs/${id}`));
export const createJob = (body) => request(api.post("/api/jobs", body));
export const updateJob = (id, body) => request(api.patch(`/api/jobs/${id}`, body));
export const deleteJob = (id) => request(api.delete(`/api/job/${id}`));