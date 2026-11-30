import { useMutation, useQuery, useQueryClient  } from "@tanstack/react-query";
import { analyzeAts, deleteResume, updateResume, fetchResume, fetchResumes, uploadResume } from "../services/resume.api";

export const useResumes = () => useQuery({
    queryKey: ["resumes"],
    queryFn: () => fetchResumes()
});

export const useResume = (id) => useQuery({
    queryKey: ["resumes", id],
    queryFn: () => fetchResume(id),
    enabled: !!id
});

function useInvalidatingMutation(mutationFn) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn,
        onSuccess: () => queryClient.invalidateQueries({
            queryKey: ["resumes"]
        })
    });
}

export const useUploadResume = () => useInvalidatingMutation(uploadResume);
export const useUpdateResume = () => useInvalidatingMutation(({ id, data }) => updateResume(id, data));
export const useDeleteResume = () => useInvalidatingMutation(deleteResume);


export const useAnalyzeAts = () => useMutation({
    mutationFn: ({ id, ...body }) => analyzeAts(id, body)
});

