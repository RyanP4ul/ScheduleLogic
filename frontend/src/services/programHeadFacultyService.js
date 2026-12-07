import api from "./api";


// ============================================================
// GET PROGRAM HEAD FACULTY
// ============================================================

export const getProgramHeadFaculty = async () => {

    return api("/faculty");

};


// ============================================================
// GET FACULTY PROFILE
// ============================================================

export const getProgramHeadFacultyById = async (id) => {

    return api(`/faculty/${id}`);

};


// ============================================================
// GET FACULTY SCHEDULES
// ============================================================

export const getProgramHeadFacultySchedules = async (id) => {

    return api(`/faculty/${id}/schedules`);

};