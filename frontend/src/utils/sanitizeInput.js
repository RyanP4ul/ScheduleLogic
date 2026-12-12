export const sanitizePersonName = (value = "") => {
    if (typeof value !== "string") {
        return "";
    }

    return value.replace(/[^\p{L}\p{M} .'\u2019-]/gu, "");
};

export const isValidPersonName = (value = "") => {
    return /^[\p{L}\p{M} .'\u2019-]+$/u.test(String(value).trim());
};

export const sanitizeCodeInput = (value = "") => {
    if (typeof value !== "string") {
        return "";
    }

    return value.replace(/[^A-Za-z0-9 _/-]/g, "");
};

export const sanitizeTextInput = (value = "") => {
    if (typeof value !== "string") {
        return "";
    }

    return value
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
        .replace(/<\/?[a-zA-Z!/?][^>]*>/g, "")
        .replace(/[<>]/g, "")
        .replace(/\b(?:javascript|vbscript)\s*:/gi, "")
        .replace(/\bdata\s*:\s*text\/html/gi, "")
        .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
};
