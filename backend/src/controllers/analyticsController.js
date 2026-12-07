const {
    trackPageView,
    getInterfaceUtilization,
    trackExport,
    getExportVolume
} = require("../services/analyticsService");

const createPageView = async (req, res) => {
    try {
        const { module, route } = req.body;

        if (!module || !route) {
            return res.status(400).json({
                message: "Module and route are required."
            });
        }

        const event = await trackPageView({
            userId: req.user?.userId || null,
            module,
            route
        });
        return res.status(201).json({
            message: "Page view tracked successfully.",
            event: {
                id: event.id,
                eventType: event.eventType,
                module: event.module,
                route: event.route,
                createdAt: event.createdAt
            }
        });
    } catch (error) {
        console.error(
            "Failed to track page view:",
            error
        );

        return res.status(500).json({
            message: "Failed to track page view."
        });
    }
};

const getInterfaceUtilizationData = async (
    req,
    res
) => {
    try {
        const utilization =
            await getInterfaceUtilization();

        return res.status(200).json({
            totalViews:
                utilization.reduce(
                    (total, item) =>
                        total + item.views,
                    0
                ),
            data: utilization
        });
    } catch (error) {
        console.error(
            "Failed to get interface utilization:",
            error
        );

        return res.status(500).json({
            message:
                "Failed to get interface utilization."
        });
    }
};

const createExport = async (
    req,
    res
) => {
    try {
        const {
            format,
            reportType
        } = req.body;

        if (!format || !reportType) {
            return res.status(400).json({
                message:
                    "Format and report type are required."
            });
        }

        const event =
            await trackExport({
                userId:
                    req.user?.userId ||
                    null,
                format,
                reportType
            });

        return res.status(201).json({
            message:
                "Export tracked successfully.",
            event: {
                id: event.id,
                eventType:
                    event.eventType,
                exportFormat:
                    event.exportFormat,
                reportType:
                    event.reportType,
                createdAt:
                    event.createdAt
            }
        });
    } catch (error) {
        console.error(
            "Failed to track export:",
            error
        );

        return res.status(500).json({
            message:
                "Failed to track export."
        });
    }
};

const getExportVolumeData = async (
    req,
    res
) => {
    try {
        const exportVolume =
            await getExportVolume();

        return res.status(200).json(
            exportVolume
        );
    } catch (error) {
        console.error(
            "Failed to get export volume:",
            error
        );

        return res.status(500).json({
            message:
                "Failed to get export volume."
        });
    }
};

module.exports = {
    createPageView,
    getInterfaceUtilizationData,
    createExport,
    getExportVolumeData
};