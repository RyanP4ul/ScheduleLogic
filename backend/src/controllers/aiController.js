
const prisma = require("../config/prisma");

const {
    analyzeSchedules,
} = require("../services/scheduleAnalysisService");

const {
    generateAIResponse,
} = require("../services/groqService");

const isAIEnabled = async () => {
    const settings = await prisma.systemSettings.findUnique({
        where: {
            id: 1,
        },
        select: {
            enableAI: true,
        },
    });

    return settings?.enableAI ?? true;
};

// ============================================================
// GET CURRENT SCHEDULING ANALYSIS
// Shared by the Dashboard Analysis and Gemini Chat endpoints.
// ============================================================


const loadSchedulingAnalysis = async (user) => {
    const isProgramHead = user.role === "PROGRAM_HEAD";
    const isFaculty = user.role === "FACULTY";

    if (isFaculty && !user.userId) {
        const error = new Error("Unable to identify the authenticated faculty account.");
        error.status = 403;
        throw error;
    }
    if (isProgramHead && !user.programId) {
        const error = new Error(
            "Your account is not assigned to a program."
        );
        error.status = 403;
        throw error;
    }

    const programId = user.programId;

    const scheduleWhere = {
        academicPeriod: {
            status: "ACTIVE",
        },
        ...(isProgramHead
            ? {
                section: {
                    programId,
                },
            }
            : {}),
        ...(isFaculty
            ? {
                facultyId: user.userId,
            }
            : {}),
    };

    const [
        schedules,
        rooms,
        users,
        sections,
    ] = await Promise.all([
        prisma.schedule.findMany({
            where: scheduleWhere,
            include: {
                faculty: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                course: {
                    select: {
                        id: true,
                        code: true,
                        name: true,
                    },
                },
                room: {
                    select: {
                        id: true,
                        name: true,
                        status: true,
                    },
                },
                section: {
                    select: {
                        id: true,
                        name: true,
                        programId: true,
                        yearLevel: true,
                    },
                },
                mergedSections: {
                    include: {
                        section: {
                            select: {
                                id: true,
                                name: true,
                                programId: true,
                                yearLevel: true,
                                status: true,
                            },
                        },
                    },
                },
            },
        }),

        // Rooms are shared across programs.
        // Faculty only receive rooms used by their active schedules.
        prisma.room.findMany({
            where: isFaculty
                ? {
                    schedules: {
                        some: {
                            facultyId: user.userId,
                            academicPeriod: {
                                status: "ACTIVE",
                            },
                        },
                    },
                }
                : {},
            select: {
                id: true,
                name: true,
                status: true,
            },
        }),

        prisma.user.findMany({
            where: {
                role: "FACULTY",
                ...(isProgramHead
                    ? {
                        OR: [
                            { programId },
                            {
                                schedules: {
                                    some: {
                                        section: {
                                            programId,
                                        },
                                        academicPeriod: {
                                            status: "ACTIVE",
                                        },
                                    },
                                },
                            },
                        ],
                    }
                    : {}),
                ...(isFaculty
                    ? {
                        id: user.userId,
                    }
                    : {}),
            },
            select: {
                id: true,
                name: true,
                role: true,
                classification: true,
            },
        }),

        prisma.section.findMany({
            where: {
                status: "ACTIVE",
                ...(isProgramHead ? { programId } : {}),
                ...(isFaculty
                    ? {
                        schedules: {
                            some: {
                                facultyId: user.userId,
                                academicPeriod: {
                                    status: "ACTIVE",
                                },
                            },
                        },
                    }
                    : {}),
            },
            select: {
                id: true,
                name: true,
                status: true,
            },
        }),
    ]);

    return analyzeSchedules({
        schedules,
        rooms,
        users,
        sections,
    });
};


const loadTodaysSchedules = async (user) => {
    const weekday = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Manila",
        weekday: "long",
    })
        .format(new Date())
        .toUpperCase();

    // Sunday is not a valid Day enum in the database.
    if (weekday === "SUNDAY") {
        return {
            weekday,
            schedules: [],
        };
    }

    const isProgramHead = user.role === "PROGRAM_HEAD";
    const isFaculty = user.role === "FACULTY";

    const schedules = await prisma.schedule.findMany({
        where: {
            day: weekday,
            academicPeriod: {
                status: "ACTIVE",
            },
            ...(isProgramHead
                ? {
                    section: {
                        programId: user.programId,
                    },
                }
                : {}),
            ...(isFaculty
                ? {
                    facultyId: user.userId,
                }
                : {}),
        },
        include: {
            faculty: {
                select: {
                    id: true,
                    name: true,
                    email: true,
                    classification: true,
                },
            },
            course: {
                select: {
                    id: true,
                    code: true,
                    name: true,
                },
            },
            section: {
                select: {
                    id: true,
                    name: true,
                    status: true,
                    programId: true,
                    yearLevel: true,
                },
            },
            mergedSections: {
                include: {
                    section: {
                        select: {
                            id: true,
                            name: true,
                            status: true,
                            programId: true,
                            yearLevel: true,
                        },
                    },
                },
            },
            room: {
                select: {
                    id: true,
                    name: true,
                },
            },
            academicPeriod: {
                select: {
                    schoolYear: true,
                    semester: true,
                    status: true,
                },
            },
        },
        orderBy: {
            startTime: "asc",
        },
    });

    return {
        weekday,
        schedules,
    };
};

// ============================================================
// CREATE AI CONVERSATION
// POST /api/ai/conversations
// ============================================================

const createConversation = async (req, res) => {
    try {
        const conversation = await prisma.aIConversation.create({
            data: {
                userId: req.user.userId,
                title: "New Chat",
            },
            select: {
                id: true,
                title: true,
                createdAt: true,
                updatedAt: true,
            },
        });

        return res.status(201).json({
            message: "Conversation created successfully.",
            conversation,
        });
    } catch (error) {
        console.error("Create conversation error:", error);

        return res.status(500).json({
            message: "Failed to create conversation.",
        });
    }
};

// ============================================================
// GET USER CONVERSATION HISTORY
// GET /api/ai/conversations
// ============================================================

const getConversations = async (req, res) => {
    try {
        const conversations = await prisma.aIConversation.findMany({
            where: {
                userId: req.user.userId,
            },
            select: {
                id: true,
                title: true,
                createdAt: true,
                updatedAt: true,
                _count: {
                    select: {
                        messages: true,
                    },
                },
            },
            orderBy: {
                updatedAt: "desc",
            },
        });

        return res.status(200).json({
            conversations,
        });
    } catch (error) {
        console.error("Get conversations error:", error);

        return res.status(500).json({
            message: "Failed to retrieve conversations.",
        });
    }
};

// ============================================================
// DELETE AI CONVERSATION
// DELETE /api/ai/conversations/:id
// ============================================================

const deleteConversation = async (req, res) => {
    try {
        const conversationId = Number(req.params.id);

        if (
            !Number.isInteger(conversationId) ||
            conversationId <= 0
        ) {
            return res.status(400).json({
                message: "Invalid conversation ID.",
            });
        }

        const result = await prisma.aIConversation.deleteMany({
            where: {
                id: conversationId,
                userId: req.user.userId,
            },
        });

        if (result.count === 0) {
            return res.status(404).json({
                message: "Conversation not found.",
            });
        }

        return res.status(200).json({
            message: "Conversation deleted successfully.",
        });
    } catch (error) {
        console.error("Delete conversation error:", error);

        return res.status(500).json({
            message: "Failed to delete conversation.",
        });
    }
};

// ============================================================
// GET ONE AI CONVERSATION
// GET /api/ai/conversations/:id
// ============================================================

const getConversation = async (req, res) => {
    try {
        const conversationId = Number(req.params.id);

        if (
            !Number.isInteger(conversationId) ||
            conversationId <= 0
        ) {
            return res.status(400).json({
                message: "Invalid conversation ID.",
            });
        }

        const conversation = await prisma.aIConversation.findFirst({
            where: {
                id: conversationId,
                userId: req.user.userId,
            },
            select: {
                id: true,
                title: true,
                createdAt: true,
                updatedAt: true,
                messages: {
                    select: {
                        id: true,
                        role: true,
                        content: true,
                        createdAt: true,
                    },
                    orderBy: {
                        createdAt: "asc",
                    },
                },
            },
        });

        if (!conversation) {
            return res.status(404).json({
                message: "Conversation not found.",
            });
        }

        return res.status(200).json({
            conversation,
        });
    } catch (error) {
        console.error("Get conversation error:", error);

        return res.status(500).json({
            message: "Failed to retrieve conversation.",
        });
    }
};

// ============================================================
// SEND MESSAGE IN AI CONVERSATION
// POST /api/ai/conversations/:id/messages
// ============================================================

const sendConversationMessage = async (req, res) => {
    try {
        const conversationId = Number(req.params.id);
        const { message } = req.body || {};
        const userId = req.user.userId;

        const aiEnabled = await isAIEnabled();

        if (!aiEnabled) {
            return res.status(403).json({
                message: "AI recommendations and chat are currently disabled by the administrator.",
            });
        }

        // Validate conversation ID.
        if (
            !Number.isInteger(conversationId) ||
            conversationId <= 0
        ) {
            return res.status(400).json({
                message: "Invalid conversation ID.",
            });
        }

        // Validate message.
        if (
            typeof message !== "string" ||
            !message.trim() ||
            message.trim().length > 2000
        ) {
            return res.status(400).json({
                message:
                    "Please provide a message between 1 and 2000 characters.",
            });
        }

        const trimmedMessage = message.trim();

        // Verify that the conversation belongs to the authenticated user.
        const conversation = await prisma.aIConversation.findFirst({
            where: {
                id: conversationId,
                userId,
            },
            select: {
                id: true,
                title: true,
            },
        });

        if (!conversation) {
            return res.status(404).json({
                message: "Conversation not found.",
            });
        }

        // Retrieve the most recent 6 messages for AI context.
        const previousMessages = await prisma.aIMessage.findMany({
            where: {
                conversationId,
            },
            select: {
                role: true,
                content: true,
            },
            orderBy: {
                createdAt: "desc",
            },
            take: 6,
        });

        // Reverse messages to restore chronological order.
        const conversationHistory = previousMessages.reverse();

        // Load fresh scheduling information for the authenticated user.
        const [analysis, todaysScheduleData] = await Promise.all([
            loadSchedulingAnalysis(req.user),
            loadTodaysSchedules(req.user),
        ]);

        // Generate the AI response using conversation history.
        const answer = await generateAIResponse({
            message: trimmedMessage,
            analysis: {
                ...analysis,
                todaysScheduleData,
            },
            conversationHistory,
        });

        // Save the user's message.
        const userMessage = await prisma.aIMessage.create({
            data: {
                conversationId,
                role: "USER",
                content: trimmedMessage,
            },
            select: {
                id: true,
                role: true,
                content: true,
                createdAt: true,
            },
        });

        // Save the assistant's response.
        const assistantMessage = await prisma.aIMessage.create({
            data: {
                conversationId,
                role: "ASSISTANT",
                content: answer,
            },
            select: {
                id: true,
                role: true,
                content: true,
                createdAt: true,
            },
        });

        // Use the first message as the conversation title.
        const updatedTitle =
            conversation.title === "New Chat"
                ? trimmedMessage.length > 50
                    ? `${trimmedMessage.substring(0, 47)}...`
                    : trimmedMessage
                : conversation.title;

        await prisma.aIConversation.update({
            where: {
                id: conversationId,
            },
            data: {
                title: updatedTitle,
            },
        });

        return res.status(200).json({
            message: "AI response generated successfully.",
            conversationId,
            title: updatedTitle,
            userMessage,
            assistantMessage,
        });
    } catch (error) {
        console.error("Send conversation message error:", error);

        return res.status(502).json({
            message:
                "The AI assistant could not generate a response. Please try again later.",
        });
    }
};

// ============================================================
// GET DASHBOARD ANALYSIS
// GET /api/ai/dashboard-analysis
// ============================================================

const getDashboardAnalysis = async (req, res) => {
    try {
        const aiEnabled = await isAIEnabled();

        if (!aiEnabled) {
            return res.status(403).json({
                message: "AI recommendations are currently disabled by the administrator.",
            });
        }

        const analysis = await loadSchedulingAnalysis(req.user);

        return res.status(200).json(analysis);
    } catch (error) {
        console.error("Dashboard analysis error:", error);

        return res.status(500).json({
            message: "Failed to analyze dashboard data.",
        });
    }
};

// ============================================================
// CHAT WITH GEMINI AI
// POST /api/ai/chat
// ============================================================

const chatWithAI = async (req, res) => {
    try {
        const aiEnabled = await isAIEnabled();

        if (!aiEnabled) {
            return res.status(403).json({
                message: "AI chat is currently disabled by the administrator.",
            });
        }

        const { message } = req.body || {};

        if (
            typeof message !== "string" ||
            !message.trim() ||
            message.trim().length > 2000
        ) {
            return res.status(400).json({
                message:
                    "Please provide a question between 1 and 2000 characters.",
            });
        }

        // Always obtain fresh scheduling data from the database.
        const [analysis, todaysScheduleData] = await Promise.all([
            loadSchedulingAnalysis(req.user),
            loadTodaysSchedules(req.user),
        ]);

        // Groq explains the data supplied by the backend.
        // It does not modify schedules or the database.
        const answer = await generateAIResponse({
            message: message.trim(),
            analysis: {
                ...analysis,
                todaysScheduleData,
            },
        });

        return res.status(200).json({
            answer,
        });
    } catch (error) {
        console.error("Groq chat error:", error);

        return res.status(502).json({
            message:
                "The AI assistant could not generate a response. Please try again later.",
        });
    }
};

module.exports = {
    getDashboardAnalysis,
    loadTodaysSchedules,
    chatWithAI,
    createConversation,
    getConversations,
    getConversation,
    deleteConversation,
    sendConversationMessage,
};