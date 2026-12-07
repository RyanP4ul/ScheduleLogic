
import api from "./api";

export const getSettings = async () => {
    return api("/settings");
};

export const updateSettings = async (settingsData) => {
    return api("/settings", {
        method: "PUT",
        body: JSON.stringify(settingsData),
    });
};

export const getBrandingSettings = async () => {
    return api("/settings/branding");
};
