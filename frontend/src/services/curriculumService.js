import api from "./api";

/* ============================================================
   CURRICULUM
   ============================================================ */

export const getCurriculums = async () => {
    return api("/curriculums");
};

export const getCurriculumById = async (id) => {
    return api(`/curriculums/${id}`);
};

export const createCurriculum = async (
    curriculumData
) => {
    return api("/curriculums", {
        method: "POST",
        body: JSON.stringify(
            curriculumData
        )
    });
};

export const updateCurriculum = async (
    id,
    curriculumData
) => {
    return api(`/curriculums/${id}`, {
        method: "PATCH",
        body: JSON.stringify(
            curriculumData
        )
    });
};

/* ============================================================
   CURRICULUM COURSES
   ============================================================ */

export const addCourseToCurriculum = async (
    curriculumId,
    courseData
) => {
    return api(
        `/curriculums/${curriculumId}/courses`,
        {
            method: "POST",
            body: JSON.stringify(
                courseData
            )
        }
    );
};

export const updateCurriculumCourse = async (
    curriculumId,
    curriculumCourseId,
    courseData
) => {
    return api(
        `/curriculums/${curriculumId}/courses/${curriculumCourseId}`,
        {
            method: "PATCH",
            body: JSON.stringify(
                courseData
            )
        }
    );
};

export const removeCourseFromCurriculum =
    async (
        curriculumId,
        curriculumCourseId
    ) => {
        return api(
            `/curriculums/${curriculumId}/courses/${curriculumCourseId}`,
            {
                method: "DELETE"
            }
        );
    };

/* ============================================================
   ACADEMIC PERIOD / SEMESTER
   ============================================================ */

export const getAcademicPeriods =
    async () => {
        return api(
            "/academic-periods"
        );
    };

export const getArchivedSemesters =
    async () => {
        return api(
            "/academic-periods/archived"
        );
    };

export const getAcademicPeriodById =
    async (id) => {
        return api(
            `/academic-periods/${id}`
        );
    };

export const archiveCurrentSemester =
    async (semesterData) => {
        const response = await api(
            "/academic-periods/archive",
            {
                method: "POST",
                body: JSON.stringify(
                    semesterData
                )
            }
        );

        return response.academicPeriod;
    };

export const restoreAcademicPeriod =
    async (id) => {
        const response = await api(
            `/academic-periods/${id}/restore`,
            {
                method: "PATCH"
            }
        );

        return response.academicPeriod;
    };