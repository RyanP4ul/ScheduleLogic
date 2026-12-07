import api from "./api";


// ============================================================
// GET ALL PROGRAMS
// ============================================================

export const getPrograms = async () => {

    return api("/programs");

};


// ============================================================
// GET PROGRAM BY ID
// ============================================================

export const getProgramById = async (id) => {

    return api(`/programs/${id}`);

};


// ============================================================
// CREATE PROGRAM
// ============================================================

export const createProgram = async (programData) => {

    return api("/programs", {

        method: "POST",

        body:
            JSON.stringify(programData)

    });

};


// ============================================================
// UPDATE PROGRAM
// ============================================================

export const updateProgram =
    async (id, programData) => {

        return api(`/programs/${id}`, {

            method: "PATCH",

            body:
                JSON.stringify(programData)

        });

    };


// ============================================================
// ARCHIVE PROGRAM
// ============================================================

export const archiveProgram =
    async (id) => {

        return api(

            `/programs/${id}/archive`,

            {

                method: "PATCH"

            }

        );

    };


// ============================================================
// RESTORE PROGRAM
// ============================================================

export const restoreProgram =
    async (id) => {

        return api(

            `/programs/${id}/restore`,

            {

                method: "PATCH"

            }

        );

    };


// ============================================================
// GET ARCHIVED PROGRAMS
//
// Programs are archived by changing Program.status.
// They are not duplicated into the Archive table.
// ============================================================

export const getArchivedPrograms =
    async () => {

        const programs =
            await getPrograms();

        if (!Array.isArray(programs)) {

            return [];

        }

        return programs.filter(

            (program) =>
                program.status === "ARCHIVED"

        );

    };