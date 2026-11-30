import  { api, getErrorMessage } from "../../../lib/axios";

async  function request(promise) {
    try {
        const { data } = await promise;
        return data.data;
    } catch (error) {
        throw new Error(getErrorMessage(error));
    }
}

export const fetchResumes = () => request(api.get("/api/resumes"));
export const fetchResume = (id) => request(api.get(`/api/resumes/${id}`));

export function uploadResume({ title, file }) {
    const formData = new FormData();
    formData.append("title", title);
    formData.append("resume", file);
    return request(api.post("/api/resumes", formData, { timeout: 60000 }));
}

export const updateResume = (id, body) => request(api.patch(`/api/resumes/${id}/ats`, body));

export const deleteResume = (id) => request(api.delete(`/api/resumes/${id}`));

export const analyzeAts = (id, body) => request(api.post(`/api/resumes/${id}/ats`, body));