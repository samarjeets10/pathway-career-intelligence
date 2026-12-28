import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createJob, deleteJob, fetchJob, fetchJobs, updateJob } from "../services/job.api";

// keepPreviousData: the list stays visible while the next page or filter loads.
export const useJobs = (params = {}) =>
    useQuery({ queryKey: ["jobs", "list", params], queryFn: () => fetchJobs(params), placeholderData: keepPreviousData });

export const useJob = (id) =>
    useQuery({ queryKey: ["jobs", "detail", id], queryFn: () => fetchJob(id), enabled: !!id });

// Invalidating ["jobs"] refreshes every list and detail query (prefix match).
function useInvalidatingMutation(mutationFn) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["jobs"] })
    });
};

export const useCreateJob = () => useInvalidatingMutation(createJob);
export const useUpdateJob = () => useInvalidatingMutation(({ id, data }) => updateJob(id, data));
export const useDeleteJob = () => useInvalidatingMutation(deleteJob);