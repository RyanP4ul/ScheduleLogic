
const prisma = require("../config/prisma");

// ============================================================
// GET ADMIN NOTIFICATIONS
// ============================================================

const getNotifications = async (req, res) => {
    try {
        const adminId = req.user.userId;

        const [notifications, unreadCount] = await Promise.all([
            prisma.notification.findMany({
                where: {
                    recipientId: adminId
                },
                include: {
                    actor: {
                        select: {
                            id: true,
                            name: true
                        }
                    }
                },
                orderBy: {
                    createdAt: "desc"
                }
            }),

            prisma.notification.count({
                where: {
                    recipientId: adminId,
                    isAcknowledged: false
                }
            })
        ]);

        return res.json({
            notifications,
            unreadCount
        });

    } catch (error) {
        console.error("Failed to get notifications:", error);

        return res.status(500).json({
            message: "Failed to get notifications"
        });
    }
};


// ============================================================
// ACKNOWLEDGE NOTIFICATION
// ============================================================

const acknowledgeNotification = async (req, res) => {
    try {
        const adminId = req.user.userId;
        const notificationId = Number(req.params.id);

        if (!Number.isInteger(notificationId) || notificationId <= 0) {
            return res.status(400).json({
                message: "Invalid notification ID"
            });
        }

        const existing = await prisma.notification.findFirst({
            where: {
                id: notificationId,
                recipientId: adminId
            }
        });

        if (!existing) {
            return res.status(404).json({
                message: "Notification not found"
            });
        }

        // Already acknowledged — return the existing record.
        if (existing.isAcknowledged) {
            return res.json({
                message: "Notification already acknowledged",
                notification: existing
            });
        }

        const notification = await prisma.notification.update({
            where: {
                id: notificationId
            },
            data: {
                isAcknowledged: true,
                acknowledgedAt: new Date()
            },
            include: {
                actor: {
                    select: {
                        id: true,
                        name: true
                    }
                }
            }
        });

        return res.json({
            message: "Notification acknowledged successfully",
            notification
        });

    } catch (error) {
        console.error("Failed to acknowledge notification:", error);

        return res.status(500).json({
            message: "Failed to acknowledge notification"
        });
    }
};


module.exports = {
    getNotifications,
    acknowledgeNotification
};
