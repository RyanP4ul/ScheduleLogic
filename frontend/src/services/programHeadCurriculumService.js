import api from "./api";


// ============================================================
// GET PROGRAM HEAD CURRICULUM
// ============================================================

export const getProgramHeadCurriculums = async () => {

    const response =
        await api("/curriculums");

    return Array.isArray(response)
        ? response
        : response.data ||
          response.curriculums ||
          [];

};


// ============================================================
// GET PROGRAM HEAD CURRICULUM BY ID
// ============================================================

export const getProgramHeadCurriculumById = async (
    id
) => {

    return api(
        `/curriculums/${id}`
    );

};