import api from "./api";


// ============================================================
// GET ALL COURSES
// ============================================================

export const getCourses = async () => {

    return api("/courses");

};


// ============================================================
// GET COURSE BY ID
// ============================================================

export const getCourseById = async (id) => {

    return api(`/courses/${id}`);

};


// ============================================================
// CREATE COURSE
// ============================================================

export const createCourse = async (courseData) => {

    return api("/courses", {

        method: "POST",

        body:
            JSON.stringify(courseData)

    });

};


// ============================================================
// UPDATE COURSE
// ============================================================

export const updateCourse =
    async (id, courseData) => {

        return api(`/courses/${id}`, {

            method: "PATCH",

            body:
                JSON.stringify(courseData)

        });

    };


// ============================================================
// ARCHIVE COURSE
// ============================================================

export const archiveCourse =
    async (id) => {

        return api(
            `/courses/${id}/archive`,
            {
                method: "PATCH"
            }
        );

    };


// ============================================================
// RESTORE COURSE
// ============================================================

export const restoreCourse =
    async (id) => {

        return api(
            `/courses/${id}/restore`,
            {
                method: "PATCH"
            }
        );

    };


 // ============================================================
 // VALIDATE BULK IMPORT COURSES (PREVIEW)
 // ============================================================

export const validateBulkImportCourses = async (courses, options = {}) => {

    const payload = {
        courses,
        autoCreateMissing: Boolean(options.autoCreateMissing)
    };

    if (Array.isArray(options.autoCreateRows)) {
        payload.autoCreateRows = options.autoCreateRows;
    }

    if (options.autoCreateItems && typeof options.autoCreateItems === "object") {
        payload.autoCreateItems = options.autoCreateItems;
    }

    return api("/courses/bulk-import/validate", {

        method: "POST",

        body: JSON.stringify(payload)

    });

};


 // ============================================================
 // BULK IMPORT COURSES
 // ============================================================

export const bulkImportCourses = async (courses, options = {}) => {

    const payload = {
        courses,
        autoCreateMissing: Boolean(options.autoCreateMissing)
    };

    if (Array.isArray(options.autoCreateRows)) {
        payload.autoCreateRows = options.autoCreateRows;
    }

    if (options.autoCreateItems && typeof options.autoCreateItems === "object") {
        payload.autoCreateItems = options.autoCreateItems;
    }

    return api("/courses/bulk-import", {

        method: "POST",

        body: JSON.stringify(payload)

    });

};
