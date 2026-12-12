const PASSWORD_FIELDS = new Set([
    "password",
    "currentPassword",
    "newPassword",
    "confirmPassword"
]);

const MULTILINE_FIELDS = new Set([
    "message",
    "prompt",
    "remarks",
    "description",
    "notes",
    "content"
]);

const DANGEROUS_KEYS = new Set([
    "__proto__",
    "constructor",
    "prototype"
]);

const stripDangerousMarkup = (value, allowMathAngles = false) => {
    let cleaned = value
        // Remove <script> and <style> blocks along with their contents
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")
        // Remove HTML comments
        .replace(/<!--[\s\S]*?-->/g, "")
        // Remove standard HTML/XML tags
        .replace(/<\/?[a-zA-Z!/?][^>]*>/g, "")
        // Remove unclosed HTML tag attempts (e.g. "<img src=x onerror=...")
        .replace(/<\/?[a-zA-Z!/?][^\s>]*/g, "")
        // Remove dangerous URI schemes
        .replace(/\b(?:javascript|vbscript)\s*:/gi, "")
        .replace(/\bdata\s*:\s*text\/html/gi, "");

    if (!allowMathAngles) {
        cleaned = cleaned.replace(/[<>]/g, "");
    }

    return cleaned;
};

const sanitizeString = (value, fieldName = "") => {
    if (typeof value !== "string") {
        return value;
    }

    if (PASSWORD_FIELDS.has(fieldName)) {
        // Never mutate valid password characters; only strip null bytes.
        return value.replace(/\u0000/g, "");
    }

    const isMultiline = MULTILINE_FIELDS.has(fieldName);

    let sanitized = value.replace(/\r\n/g, "\n");

    // Strip null bytes and ASCII control characters
    if (isMultiline) {
        sanitized = sanitized.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
    } else {
        sanitized = sanitized.replace(/[\u0000-\u001F\u007F]/g, " ");
    }

    sanitized = stripDangerousMarkup(sanitized, isMultiline);

    return sanitized.trim();
};

const sanitizeValue = (value, fieldName = "") => {
    if (typeof value === "string") {
        return sanitizeString(value, fieldName);
    }

    if (Array.isArray(value)) {
        return value.map((item) => sanitizeValue(item, fieldName));
    }

    if (value && typeof value === "object") {
        const sanitizedObject = {};

        for (const [key, nestedValue] of Object.entries(value)) {
            if (DANGEROUS_KEYS.has(key)) {
                continue;
            }

            sanitizedObject[key] = sanitizeValue(nestedValue, key);
        }

        return sanitizedObject;
    }

    return value;
};

const sanitizeInput = (req, res, next) => {
    if (req.body && typeof req.body === "object") {
        req.body = sanitizeValue(req.body);
    }

    if (req.query && typeof req.query === "object") {
        req.query = sanitizeValue(req.query);
    }

    if (req.params && typeof req.params === "object") {
        req.params = sanitizeValue(req.params);
    }

    next();
};

module.exports = sanitizeInput;
module.exports.sanitizeString = sanitizeString;
module.exports.sanitizeValue = sanitizeValue;
