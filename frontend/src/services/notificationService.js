
import api from "./api";

// Get notifications for the logged-in Admin.
export const getNotifications = async () => {
    return api("/notifications");
};

// Acknowledge a notification.
export const acknowledgeNotification = async (notificationId) => {
    return api(`/notifications/${notificationId}/acknowledge`, {
        method: "PATCH"
    });
};
