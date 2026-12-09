const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const handleSessionExpired = () => {
    localStorage.removeItem("token");
    sessionStorage.removeItem("token");

    window.location.href = "/login?sessionExpired=true";
};

const api = async (endpoint, options = {}) => {
    const token =
        localStorage.getItem("token") ||
        sessionStorage.getItem("token");

    const response = await fetch(
        `${API_URL}${endpoint}`,
        {
            ...options,

            headers: {
                "Content-Type": "application/json",

                ...(token && {
                    Authorization: `Bearer ${token}`
                }),

                ...options.headers
            }
        }
    );

    let data = {};

    try {
        data = await response.json();
    } catch {
        data = {};
    }

    if (!response.ok) {
        const validationErrors = Array.isArray(data.errors)
            ? data.errors
                .map(error => {
                    if (error?.row !== undefined && Array.isArray(error?.issues)) {
                        const codeLabel = error.code ? ` (${error.code})` : "";
                        return `Row ${error.row}${codeLabel}: ${error.issues.join("; ")}`;
                    }
                    if (error?.field && error?.message) {
                        return `${error.field}: ${error.message}`;
                    }
                    return error?.message || String(error);
                })
                .join(" | ")
            : data.errors?.fieldErrors
                ? Object.entries(data.errors.fieldErrors)
                    .map(([field, messages]) =>
                        `${field}: ${messages.join(", ")}`
                    )
                    .join(", ")
                : "";

        if (response.status === 401 && data.sessionExpired) {
            handleSessionExpired();
        }

        const error = new Error(
            validationErrors ||
            data.message ||
            "Something went wrong"
        );

        error.status = response.status;
        error.data = data;

        throw error;
    }

    return data;
};

export default api;


export const downloadArchive = async (archiveId) => {
    const token =
        localStorage.getItem("token") ||
        sessionStorage.getItem("token");

    const response = await fetch(
        `${API_URL}/archives/${archiveId}/download`,
        {
            headers: {
                ...(token && {
                    Authorization: `Bearer ${token}`
                })
            }
        }
    );

    if (!response.ok) {
        let data = {};

        try {
            data = await response.json();
        } catch {
            data = {};
        }

        if (response.status === 401 && data.sessionExpired) {
            handleSessionExpired();
        }

        throw new Error(
            data.message || "Failed to download archive."
        );
    }

    return response.blob();
};
