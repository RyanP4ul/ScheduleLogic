import {
    createContext,
    useContext,
    useEffect,
    useState,
} from "react";

import { getSettings } from "../services/settingsService";

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
    const [settings, setSettings] = useState(null);
    const [loadingSettings, setLoadingSettings] = useState(true);

    useEffect(() => {
        const loadSettings = async () => {
            try {
                const response = await getSettings();

                console.log("Settings API response:", response);

                setSettings(response?.settings || response || {});
            } catch (error) {
                console.error("Failed to load system settings:", error);
                setSettings({});
            } finally {
                setLoadingSettings(false);
            }
        };

        loadSettings();
    }, []);

    const timeFormat = settings?.timeFormat || "12-hour";

    console.log("Current saved time format:", timeFormat);

    const formatTime = (time) => {
        if (!time) return "";

        const [hours, minutes] = time.split(":").map(Number);

        if (Number.isNaN(hours) || Number.isNaN(minutes)) {
            return time;
        }

        if (timeFormat === "24-hour") {
            return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
        }

        const period = hours >= 12 ? "PM" : "AM";
        const displayHour = hours % 12 || 12;

        return `${displayHour}:${String(minutes).padStart(2, "0")} ${period}`;
    };

    return (
        <SettingsContext.Provider
            value={{
                settings,
                setSettings,
                loadingSettings,
                timeFormat,
                formatTime,
            }}
        >
            {children}
        </SettingsContext.Provider>
    );
}

export function useSettings() {
    const context = useContext(SettingsContext);

    if (!context) {
        throw new Error(
            "useSettings must be used inside SettingsProvider."
        );
    }

    return context;
}