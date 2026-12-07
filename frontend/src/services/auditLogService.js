import api from "./api";

export const getAuditLogs = async (filters = {}) => {
    const params = new URLSearchParams();

    if (filters.module) {
        params.append("module", filters.module);
    }

    if (filters.action) {
        params.append("action", filters.action);
    }

    if (filters.userId) {
        params.append("userId", filters.userId);
    }

    if (filters.startDate) {
        params.append("startDate", filters.startDate);
    }

    if (filters.endDate) {
        params.append("endDate", filters.endDate);
    }

    if (filters.academicYear) {
        params.append("academicYear", filters.academicYear);
    }

    params.append("page", filters.page || 1);
    params.append("limit", filters.limit || 7);

    const query = params.toString();

    return api(
        `/audit-logs${query ? `?${query}` : ""}`
    );
};