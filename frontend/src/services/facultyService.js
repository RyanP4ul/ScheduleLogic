import api from "./api";

// ============================================================
// GET FACULTY
// Used by Admin Faculty Management
// ============================================================

export const getFaculty = async () => {
    const users = await api("/users");

    return users.filter(
        (user) =>
            user.role === "FACULTY" ||
            user.role === "PROGRAM_HEAD"
    );
};

// ============================================================
// GET FACULTY BY ID
// Used by Admin Faculty Management
// ============================================================

export const getFacultyById = async (id) => {
    return api(`/users/${id}`);
};

// ============================================================
// CREATE FACULTY
// Used by Admin Faculty Management
// ============================================================

export const createFaculty = async (facultyData) => {
    return api("/users", {
        method: "POST",
        body: JSON.stringify({
            name: facultyData.name,
            email: facultyData.email,
            password: facultyData.password,
            role: facultyData.role,
            department: facultyData.department,
            ...(facultyData.programId
                ? { programId: Number(facultyData.programId) }
                : {}),
            classification: facultyData.classification,
            availability: facultyData.availability
        })
    });
};

// ============================================================
// UPDATE FACULTY
// Used by Admin Faculty Management
// ============================================================

export const updateFaculty = async (
    id,
    facultyData
) => {
    return api(`/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
            name: facultyData.name,
            email: facultyData.email,
            role: facultyData.role,
            department: facultyData.department,
            programId:Number(facultyData.programId),
            classification:facultyData.classification,
            availability:facultyData.availability
        })
    });
};

export const updateProgramHeadFaculty = async (
    id,
    facultyData
) => {
    return api(`/users/${id}`, {
        method: "PATCH",
        body: JSON.stringify({
            name: facultyData.name,
            email: facultyData.email,
            classification: facultyData.classification,
            availability: facultyData.availability
        })
    });
};

// ============================================================
// GET MY FACULTY PROFILE
// Used by Faculty Portal
// ============================================================

export const getMyFacultyProfile = async () => {
    const data = await api("/faculty");

    if (Array.isArray(data)) {
        return data[0] || null;
    }

    return data;
};

// ============================================================
// GET MY FACULTY SCHEDULES
// Used by Faculty "My Schedule"
// ============================================================

export const getMyFacultySchedules = async (
    facultyId
) => {
    return api(`/faculty/${facultyId}/schedules`);
};