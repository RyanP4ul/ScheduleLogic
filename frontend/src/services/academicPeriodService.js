import api from "./api";

export const getAcademicPeriods = async () => {
    return api("/academic-periods");
};

export const getArchivedSemesters = async () => {
    return api("/academic-periods/archived");
};

export const getAcademicPeriodById = async (id) => {
    return api(`/academic-periods/${id}`);
};

export const createAcademicPeriod = async (periodData) => {
    return api("/academic-periods", {
        method: "POST",
        body: JSON.stringify(periodData)
    });
};

export const archiveAcademicPeriod = async (id) => {
    return api(`/academic-periods/${id}/archive`, {
        method: "PATCH"
    });
};

export const restoreAcademicPeriod = async (id) => {
    return api(`/academic-periods/${id}/restore`, {
        method: "PATCH"
    });
};