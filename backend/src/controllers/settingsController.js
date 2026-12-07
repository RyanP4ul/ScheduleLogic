
const prisma = require("../config/prisma");

const DEFAULT_SETTINGS_ID = 1;

const SETTINGS_FIELDS = [
    "institutionName",
    "shortName",
    "address",
    "email",
    "phone",
    "enableAI",
    "autoBackup",
    "maintenanceMode",
    "blockWednesdayEvent",
    "allowFacultyAvailabilityEdits",
    "dateFormat",
    "timeFormat",
    "itemsPerPage",
    "sessionTimeout",
];

const getSettings = async (req, res) => {
    try {
        const settings = await prisma.systemSettings.upsert({
            where: { id: DEFAULT_SETTINGS_ID },
            update: {},
            create: {},
        });

        return res.status(200).json({ settings });
    } catch (error) {
        console.error("Get system settings error:", error);

        return res.status(500).json({
            message: "Failed to load system settings.",
        });
    }
};

const updateSettings = async (req, res) => {
    try {
        const body = req.body || {};
        const data = {};

        for (const field of SETTINGS_FIELDS) {
            if (Object.prototype.hasOwnProperty.call(body, field)) {
                data[field] = body[field];
            }
        }

        if (Object.keys(data).length === 0) {
            return res.status(400).json({
                message: "No valid settings were provided.",
            });
        }

        const stringFields = [
            "institutionName",
            "shortName",
            "address",
            "email",
            "phone",
            "dateFormat",
            "timeFormat",
        ];

        for (const field of stringFields) {
            if (
                field in data &&
                (typeof data[field] !== "string" ||
                    !data[field].trim())
            ) {
                return res.status(400).json({
                    message: `${field} must be a non-empty string.`,
                });
            }
        }

        for (const field of [
            "enableAI",
            "autoBackup",
            "maintenanceMode",
            "blockWednesdayEvent",
            "allowFacultyAvailabilityEdits",
        ]) {
            if (field in data && typeof data[field] !== "boolean") {
                return res.status(400).json({
                    message: `${field} must be a boolean.`,
                });
            }
        }

        if (
            "email" in data &&
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)
        ) {
            return res.status(400).json({
                message: "Please provide a valid institution email.",
            });
        }

        if (
            "itemsPerPage" in data &&
            (!Number.isInteger(data.itemsPerPage) ||
                ![10, 25, 50, 100].includes(data.itemsPerPage))
        ) {
            return res.status(400).json({
                message: "Items per page must be 10, 25, 50, or 100.",
            });
        }

        if (
            "sessionTimeout" in data &&
            (!Number.isInteger(data.sessionTimeout) ||
                data.sessionTimeout < 5 ||
                data.sessionTimeout > 480)
        ) {
            return res.status(400).json({
                message: "Session timeout must be between 5 and 480 minutes.",
            });
        }

        if (
            "timeFormat" in data &&
            !["12-hour", "24-hour"].includes(data.timeFormat)
        ) {
            return res.status(400).json({
                message: "Invalid time format.",
            });
        }

        if (
            "dateFormat" in data &&
            ![
                "MMMM DD, YYYY",
                "MM/DD/YYYY",
                "DD/MM/YYYY",
                "YYYY-MM-DD",
            ].includes(data.dateFormat)
        ) {
            return res.status(400).json({
                message: "Invalid date format.",
            });
        }

        // Trim text fields before saving.
        for (const field of stringFields) {
            if (field in data) {
                data[field] = data[field].trim();
            }
        }

        const settings = await prisma.systemSettings.upsert({
            where: { id: DEFAULT_SETTINGS_ID },
            update: data,
            create: data,
        });

        return res.status(200).json({
            message: "System settings saved successfully.",
            settings,
        });
    } catch (error) {
        console.error("Update system settings error:", error);

        return res.status(500).json({
            message: "Failed to save system settings.",
        });
    }
};

const getBrandingSettings = async (req, res) => {
    try {
        const settings = await prisma.systemSettings.upsert({
            where: { id: DEFAULT_SETTINGS_ID },
            update: {},
            create: {},
            select: {
                institutionName: true,
            },
        });

        return res.status(200).json({ settings });
    } catch (error) {
        console.error("Get branding settings error:", error);

        return res.status(500).json({
            message: "Failed to load institution branding.",
        });
    }
};


module.exports = {
    getSettings,
    updateSettings,
    getBrandingSettings,
};

