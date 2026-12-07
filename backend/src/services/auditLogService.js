const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();


// ======================================================
// CREATE AUDIT LOG
// ======================================================

const createAuditLog = async ({
    userId = null,
    action,
    module,
    description,
    academicYear = null,
    ipAddress = null
}) => {
    try {
        return await prisma.auditLog.create({
            data: {
                userId,
                action,
                module,
                description,
                academicYear,
                ipAddress
            }
        });
    } catch (error) {
        console.error("Create audit log error:", error);

        // Audit logging should not break the actual operation.
        return null;
    }
};


// ======================================================
// GET AUDIT LOGS
// ======================================================

const getAuditLogs = async ({
    module,
    action,
    userId,
    startDate,
    endDate,
    academicYear,
    page = 1,
    limit = 7
}) => {
    const where = {};

    // Module filter
    if (module) {
        where.module = module;
    }

    // Action filter
    if (action) {
        where.action = action;
    }

    // User filter
    if (userId) {
        where.userId = Number(userId);
    }

    // Academic year filter
    if (academicYear) {
        where.academicYear = academicYear;
    }

    // Date range filter
    if (startDate || endDate) {
        where.createdAt = {};

        if (startDate) {
            where.createdAt.gte = new Date(`${startDate}T00:00:00`);
        }

        if (endDate) {
            where.createdAt.lte = new Date(`${endDate}T23:59:59.999`);
        }
    }

    const pageNumber = Math.max(Number(page) || 1, 1);
    const pageSize = Math.min(
        Math.max(Number(limit) || 7, 1),
        100
    );

    const skip = (pageNumber - 1) * pageSize;

    const [logs, total] = await Promise.all([
        prisma.auditLog.findMany({
            where,
            skip,
            take: pageSize,
            include: {
                user: {
                    select: {
                        id: true,
                        name: true,
                        role: true
                    }
                }
            },
            orderBy: {
                createdAt: "desc"
            }
        }),

        prisma.auditLog.count({
            where
        })
    ]);

    return {
        logs,
        pagination: {
            page: pageNumber,
            limit: pageSize,
            total,
            totalPages: Math.ceil(total / pageSize)
        }
    };
};


// ======================================================
// GET AUDIT LOG BY ID
// ======================================================

const getAuditLogById = async (id) => {
    return prisma.auditLog.findUnique({
        where: {
            id: Number(id)
        },
        include: {
            user: {
                select: {
                    id: true,
                    name: true,
                    role: true
                }
            }
        }
    });
};


module.exports = {
    createAuditLog,
    getAuditLogs,
    getAuditLogById
};