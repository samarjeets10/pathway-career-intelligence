import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createAnalysis, deleteAnalysis, fetchAnalyses, fetchAnalysis } from "../services/analysis.api";

export const useAnalyses = (params = {}) =>
    useQuery({ queryKey: ["analyses", "list", params], queryFn: () => fetchAnalyses(params), placeholderData: keepPreviousData });

export const useAnalysis = (id) =>
    useQuery({ queryKey: ["analyses", "detail", id], queryFn: () => fetchAnalysis(id), enabled: !!id });

function useInvalidatingMutation(mutationFn) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ["analyses"] })
    });
}

export const useCreateAnalysis = () => useInvalidatingMutation(createAnalysis);
export const useDeleteAnalysis = () => useInvalidatingMutation(deleteAnalysis);