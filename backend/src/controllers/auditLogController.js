const {
    getAuditLogs,
    getAuditLogById
} = require("../services/auditLogService");


const getAllAuditLogs = async (req, res) => {
    try {
        const {
            module,
            action,
            userId,
            startDate,
            endDate,
            academicYear,
            page,
            limit
        } = req.query;

        const result = await getAuditLogs({
            module,
            action,
            userId,
            startDate,
            endDate,
            academicYear,
            page,
            limit
        });

        res.status(200).json(result);

    } catch (error) {
        console.error("Get audit logs error:", error);

        res.status(500).json({
            message: "Failed to retrieve audit logs."
        });
    }
};


const getSingleAuditLog = async (req, res) => {
    try {
        const { id } = req.params;

        const log = await getAuditLogById(id);

        if (!log) {
            return res.status(404).json({
                message: "Audit log not found."
            });
        }

        res.status(200).json(log);

    } catch (error) {
        console.error("Get audit log error:", error);

        res.status(500).json({
            message: "Failed to retrieve audit log."
        });
    }
};


module.exports = {
    getAllAuditLogs,
    getSingleAuditLog
};