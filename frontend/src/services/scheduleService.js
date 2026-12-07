    import api from "./api";


    // ============================================================
    // GET ALL SCHEDULES
    // ============================================================

    export const getSchedules = async () => {

        return api("/schedules");

    };


    // ============================================================
    // GET SCHEDULE BY ID
    // ============================================================

    export const getScheduleById = async (id) => {

        return api(`/schedules/${id}`);

    };


    // ============================================================
    // CREATE SCHEDULE
    // ============================================================

    export const createSchedule = async (scheduleData) => {

        return api("/schedules", {

            method: "POST",

            body:
                JSON.stringify(scheduleData)

        });

    };


    // ============================================================
    // UPDATE SCHEDULE
    // ============================================================

    export const updateSchedule = async (
        id,
        scheduleData
    ) => {

        return api(`/schedules/${id}`, {

            method: "PATCH",

            body:
                JSON.stringify(scheduleData)

        });

    };


    // ============================================================
    // DELETE SCHEDULE
    // ============================================================

    export const deleteSchedule = async (id) => {

        return api(`/schedules/${id}`, {

            method: "DELETE"

        });

    };


    // ============================================================
    // AUTO GENERATE SCHEDULES
    // ============================================================

    export const generateSchedules = async (
        programId,
        semester
    ) => {

        return api("/schedules/generate", {

            method: "POST",

            body:
                JSON.stringify({
                    programId,
                    semester
                })

        });

    };


    // ============================================================
    // CONFIRM GENERATED SCHEDULES
    // ============================================================

    export const confirmSchedules = async (
        programId,
        semester,
        schedules
    ) => {

        return api("/schedules/confirm", {

            method: "POST",

            body:
                JSON.stringify({
                    programId,
                    semester,
                    schedules
                })

        });

    };