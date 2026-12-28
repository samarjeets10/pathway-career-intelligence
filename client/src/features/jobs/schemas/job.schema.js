import { z } from "zod";
import { EMPLOYMENT_TYPES, JOB_STATUSES } from "../constants";

const isHttpUrl = (value) => {
    try {
        const { protocol } = new URL(value);
        return protocol === "http:" || protocol === "https:";
    } catch {
        return false;
    }
};

// Mirrors the server rules so users get instant feedback; the server still validates everything.
export const jobFormSchema = z.object({
    title: z.string().trim().min(1, "Title is required.").max(120, "Max 120 characters."),
    company: z.string().trim().min(1, "Company is required.").max(120, "Max 120 characters."),
    location: z.string().trim().max(120, "Max 120 characters."),
    employmentType: z.enum(EMPLOYMENT_TYPES),
    status: z.enum(JOB_STATUSES),
    sourceUrl: z
        .string()
        .trim()
        .max(500, "Max 500 characters.")
        .refine((value) => !value || isHttpUrl(value), "Must be a valid http(s) URL."),
    description: z
        .string()
        .trim()
        .min(50, "Paste the full job description (at least 50 characters).")
        .max(15000, "Max 15,000 characters."),
    notes: z.string().trim().max(2000, "Max 2,000 characters.")
});

// Empty optional fields are left out of the request instead of being sent as "".
export function toPayload(values) {
    return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== ""));
}