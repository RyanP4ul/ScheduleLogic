
const Groq = require("groq-sdk");

const apiKey = process.env.GROQ_API_KEY;

if (!apiKey) {
    throw new Error(
        "GROQ_API_KEY is missing from the backend .env file."
    );
}

const groq = new Groq({ apiKey });

// Keep only the schedule information needed by ScheduLogic AI.
const compactSchedule = (schedule) => ({
    id: schedule.id,
    day: schedule.day,
    startTime: schedule.startTime,
    endTime: schedule.endTime,

    faculty: schedule.faculty?.name || null,

    course: schedule.course
        ? {
            code: schedule.course.code,
            name: schedule.course.name,
        }
        : null,

    room: schedule.room
        ? {
            name: schedule.room.name,
            status: schedule.room.status || null,
        }
        : null,

    section: schedule.section
        ? {
            name: schedule.section.name,
            yearLevel: schedule.section.yearLevel,
        }
        : null,

    mergedSections: (schedule.mergedSections || [])
        .map((item) => ({
            section: item.section
                ? {
                    name: item.section.name,
                    yearLevel: item.section.yearLevel,
                }
                : null,
        }))
        .filter((item) => item.section),
});

async function generateAIResponse({
    message,
    analysis,
    conversationHistory = [],
}) {
    const compactAnalysis = {
        summary: analysis.summary,

        schedules: (analysis.schedules || []).map(compactSchedule),

        conflicts: analysis.conflicts || [],

        roomWarnings: analysis.roomWarnings || [],

        facultyWorkload: analysis.facultyWorkload || [],

        todaysScheduleData: analysis.todaysScheduleData
            ? {
                weekday: analysis.todaysScheduleData.weekday,
                schedules: (
                    analysis.todaysScheduleData.schedules || []
                ).map(compactSchedule),
            }
            : null,
    };

    const systemPrompt = `
You are ScheduLogic AI, an assistant for academic scheduling.

Help the user understand schedules, faculty workloads,
room availability, scheduling conflicts, and possible improvements.

Rules:
- Use only the supplied analysis data to make claims about current schedules.
- Do not invent faculty, rooms, subjects, or scheduling facts.
- Clearly distinguish confirmed conflicts from suggestions.
- Never claim that a schedule change has been applied.
- Do not recommend violating scheduling constraints.
- If the data is insufficient, explain what information is missing.
- Give practical, concise answers.
- Adapt your answers to the user's role and available data.
- For questions about today's classes, use todaysScheduleData.
- Today's weekday is provided in todaysScheduleData.weekday.
- Use only the schedule records supplied by the backend.
- A schedule may have one primary section and additional sections in mergedSections.
- Treat a schedule as merged only when mergedSections contains one or more linked section records.
- The primary section and all sections inside mergedSections attend the same scheduled class.
- When identifying merged sections, include the primary section and all linked sections.
- Do not count the primary section as an additional merged section.
- If mergedSections is empty, treat the schedule as a regular, non-merged schedule.
- When answering questions about merged schedules, identify all participating sections by name.
- Do not assume that two sections are merged just because they have the same course, faculty, room, or schedule time.
- If todaysScheduleData.schedules is empty, clearly say no scheduled classes were found for that weekday in the active academic period.

CURRENT SCHEDULING ANALYSIS:
${JSON.stringify(compactAnalysis)}
`.trim();

    try {
        const response = await groq.chat.completions.create({
            model: "openai/gpt-oss-120b",
            messages: [
                {
                    role: "system",
                    content: systemPrompt,
                },
                ...conversationHistory.map((item) => ({
                    role: item.role === "USER" ? "user" : "assistant",
                    content: item.content,
                })),
                {
                    role: "user",
                    content: message,
                },
            ],
            temperature: 0.3,
        });

        return (
            response.choices?.[0]?.message?.content?.trim() ||
            "Groq did not return a text response."
        );
    } catch (error) {
        console.error("Groq AI error:", error.message);
        throw error;
    }
}

module.exports = {
    generateAIResponse,
};
