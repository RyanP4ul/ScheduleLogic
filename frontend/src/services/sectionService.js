import api from "./api";


// ============================================================
// GET ALL SECTIONS
// ============================================================

export const getSections = async () => {

    return api("/sections");

};


// ============================================================
// GET SECTION BY ID
// ============================================================

export const getSectionById = async (id) => {

    return api(`/sections/${id}`);

};


// ============================================================
// CREATE SECTION
// ============================================================

export const createSection = async (sectionData) => {

    return api("/sections", {

        method: "POST",

        body:
            JSON.stringify(sectionData)

    });

};


// ============================================================
// UPDATE SECTION
// ============================================================

export const updateSection =
    async (id, sectionData) => {

        return api(`/sections/${id}`, {

            method: "PATCH",

            body:
                JSON.stringify(sectionData)

        });

    };


// ============================================================
// ARCHIVE SECTION
// ============================================================

export const archiveSection =
    async (id) => {

        return api(
            `/sections/${id}/archive`,
            {
                method: "PATCH"
            }
        );

    };


// ============================================================
// RESTORE SECTION
// ============================================================

export const restoreSection =
    async (id) => {

        return api(
            `/sections/${id}/restore`,
            {
                method: "PATCH"
            }
        );

    };