import { useEffect, useState } from "react";
import {
    Printer,
    Save,
    Clock3,
    Sun,
    Moon,
} from "lucide-react";
import "../../styles/admin/settings.css";
import { getSettings, updateSettings } from "../../services/settingsService";
import { useSettings } from "../../context/SettingsContext";

const INITIAL_SETTINGS = {
    institutionName: "STI College Balagtas",
    enableAI: true,
    autoBackup: true,
    maintenanceMode: false,
    allowFacultyAvailabilityEdits: true,
    dateFormat: "MMMM DD, YYYY",
    timeFormat: "12-hour",
    sessionTimeout: "60",
};

function SettingsPage() {
    const [settings, setSettings] = useState(INITIAL_SETTINGS);
    const [theme, setTheme] = useState(
        () => localStorage.getItem("schedulogic-theme") || "light"
    );
    const [savedMessage, setSavedMessage] = useState("");

    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const { setSettings: setGlobalSettings } = useSettings();

    useEffect(() => {
        let isMounted = true;

        const loadSettings = async () => {
            try {
                const response = await getSettings();
                const savedSettings = response?.settings ?? response;

                if (isMounted && savedSettings) {
                    setSettings((current) => ({
                        ...current,
                        ...savedSettings,
                        sessionTimeout: String(
                            savedSettings.sessionTimeout ?? current.sessionTimeout
                        ),
                    }));

                }
            } catch (error) {
                console.error("Failed to load system settings:", error);

                if (isMounted) {
                    setSavedMessage(
                        error.message || "Failed to load settings."
                    );
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        loadSettings();

        return () => {
            isMounted = false;
        };
    }, []);

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("schedulogic-theme", theme);
    }, [theme]);

    const updateSetting = (key, value) => {
        setSettings((current) => ({ ...current, [key]: value }));
        setSavedMessage("");
    };


    const handleSave = async (event) => {
        event.preventDefault();

        setIsSaving(true);
        setSavedMessage("");

        try {
            const payload = {
                ...settings,
                sessionTimeout: Number(settings.sessionTimeout),
            };

            const response = await updateSettings(payload);
            const savedSettings = response?.settings ?? response;

            const updatedSettings = {
                ...payload,
                ...(savedSettings && typeof savedSettings === "object"
                    ? savedSettings
                    : {}),
            };

            setSettings((current) => ({
                ...current,
                ...updatedSettings,
            }));

            setGlobalSettings((current) => ({
                ...current,
                ...updatedSettings,
            }));

            setSavedMessage(
                response?.message || "Settings saved successfully."
            );
        } catch (error) {
            console.error("Failed to save system settings:", error);

            setSavedMessage(
                error.message || "Failed to save settings. Please try again."
            );
        } finally {
            setIsSaving(false);
        }
    };


    const openAuditLog = () => {
        window.location.href = "/admin/audit-logs";
    };

    return (
        <div className="settings-page">
            <div className="settings-page-header">
                <div>
                    <h1>Settings and Configurations</h1>
                    <p>Configure system preferences and settings.</p>
                </div>

                <div className="settings-header-actions">
                    <button
                        type="button"
                        className="settings-button settings-button-secondary"
                        onClick={openAuditLog}
                    >
                        <Printer size={16} />
                        Audit Log
                    </button>
                    <button
                        type="submit"
                        form="settings-form"
                        className="settings-button settings-button-primary"
                        disabled={isSaving || isLoading}
                    >
                        <Save size={16} />
                        {isSaving ? "Saving..." : "Save All Changes"}
                    </button>
                </div>
            </div>

            {isLoading ? (
                <div className="settings-loading" role="status">
                    Loading settings...
                </div>
            ) : (
                <form id="settings-form" onSubmit={handleSave}>
                    <div className="settings-general-grid">
                        <section className="settings-section institution-section">
                            <h2>Institution Information</h2>

                            <label className="settings-field">
                                <span>Institution Name</span>
                                <input
                                    type="text"
                                    value={settings.institutionName}
                                    disabled
                                />
                                <small>Institution name is fixed and cannot be changed.</small>
                            </label>

                        </section>

                        <section className="settings-section preferences-section">
                            <h2>System Preferences</h2>

                            <div className="settings-toggle-row">
                                <div>
                                    <strong>Enable AI Recommendations</strong>
                                    <p>Allow the system to generate AI-powered suggestions.</p>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={settings.enableAI}
                                    className={`settings-switch ${settings.enableAI ? "on" : ""}`}
                                    onClick={() => updateSetting("enableAI", !settings.enableAI)}
                                >
                                    <span />
                                </button>
                            </div>

                            <div className="settings-toggle-row">
                                <div>
                                    <strong>Auto Backup</strong>
                                    <p>Automatically back up system data daily.</p>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={settings.autoBackup}
                                    className={`settings-switch ${settings.autoBackup ? "on" : ""}`}
                                    onClick={() => updateSetting("autoBackup", !settings.autoBackup)}
                                >
                                    <span />
                                </button>
                            </div>

                            <div className="settings-toggle-row">
                                <div>
                                    <strong>Maintenance Mode</strong>
                                    <p>Temporarily disable system access for maintenance.</p>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={settings.maintenanceMode}
                                    className={`settings-switch ${settings.maintenanceMode ? "on" : ""}`}
                                    onClick={() => updateSetting("maintenanceMode", !settings.maintenanceMode)}
                                >
                                    <span />
                                </button>
                            </div>

                            <div className="settings-toggle-row">
                                <div>
                                    <strong>Faculty Availability Editing</strong>
                                    <p>
                                        Allow faculty members to add, edit, or delete their availability preferences.
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={settings.allowFacultyAvailabilityEdits}
                                    className={`settings-switch ${settings.allowFacultyAvailabilityEdits ? "on" : ""
                                        }`}
                                    onClick={() =>
                                        updateSetting(
                                            "allowFacultyAvailabilityEdits",
                                            !settings.allowFacultyAvailabilityEdits
                                        )
                                    }
                                >
                                    <span />
                                </button>
                            </div>

                            <label className="settings-field">
                                <span>Date Format</span>
                                <select
                                    value={settings.dateFormat}
                                    onChange={(event) => updateSetting("dateFormat", event.target.value)}
                                >
                                    <option value="MMMM DD, YYYY">MMMM DD, YYYY (May 17, 2024)</option>
                                    <option value="MM/DD/YYYY">MM/DD/YYYY (05/17/2024)</option>
                                    <option value="DD/MM/YYYY">DD/MM/YYYY (17/05/2024)</option>
                                    <option value="YYYY-MM-DD">YYYY-MM-DD (2024-05-17)</option>
                                </select>
                            </label>

                            <label className="settings-field">
                                <span>Time Format</span>
                                <select
                                    value={settings.timeFormat}
                                    onChange={(event) => updateSetting("timeFormat", event.target.value)}
                                >
                                    <option value="12-hour">12-Hour (hh:mm AM/PM)</option>
                                    <option value="24-hour">24-Hour (HH:mm)</option>
                                </select>
                            </label>
                        </section>

                        <section className="settings-section theme-section">
                            <h2>Theme</h2>

                            <p className="settings-section-description">
                                Choose how ScheduLogic appears across the system.
                            </p>

                            <div className="settings-theme-options">
                                <button
                                    type="button"
                                    className={`settings-theme-option ${theme === "light" ? "active" : ""
                                        }`}
                                    onClick={() => setTheme("light")}
                                >
                                    <div className="settings-theme-icon">
                                        <Sun size={18} />
                                    </div>

                                    <strong>Light</strong>
                                </button>

                                <button
                                    type="button"
                                    className={`settings-theme-option ${theme === "dark" ? "active" : ""
                                        }`}
                                    onClick={() => setTheme("dark")}
                                >
                                    <div className="settings-theme-icon">
                                        <Moon size={18} />
                                    </div>

                                    <strong>Dark</strong>
                                </button>
                            </div>
                        </section>
                    </div>

                    <div className="settings-bottom-grid">
                        <section className="settings-section session-section">
                            <h2>Session Settings</h2>
                            <label className="settings-field settings-session-field">
                                <span>Session Timeout (Minutes)</span>
                                <input
                                    type="number"
                                    min="5"
                                    max="480"
                                    value={settings.sessionTimeout}
                                    onChange={(event) => updateSetting("sessionTimeout", event.target.value)}
                                />
                                <small>Automatically log out inactive users.</small>
                            </label>
                        </section>
                        <div className="settings-bottom-note">
                            <Clock3 size={19} />
                            <div>
                                <strong>General configuration</strong>
                                <p>Manage system identity and preferences for ScheduLogic.</p>
                            </div>
                        </div>
                    </div>

                    {savedMessage && (
                        <div className="settings-save-message" role="status">
                            {savedMessage}
                        </div>
                    )}
                </form>
            )}
        </div>
    );
}

export default SettingsPage;