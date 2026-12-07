
const escapeHtml = (value = "") => {
    return String(value)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
};

// ============================================================
// SEND TEMPORARY PASSWORD EMAIL
// ============================================================

const sendTemporaryPasswordEmail = async ({
    name,
    email,
    password
}) => {

    const apiKey = process.env.BREVO_API_KEY;
    const senderEmail = process.env.BREVO_SENDER_EMAIL;
    const senderName =
        process.env.BREVO_SENDER_NAME ||
        "ScheduLogic - STI College Balagtas";

    if (!apiKey || !senderEmail) {
        throw new Error(
            "Brevo API key or sender email is not configured."
        );
    }

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safePassword = escapeHtml(password);

    const response = await fetch(
        "https://api.brevo.com/v3/smtp/email",
        {
            method: "POST",

            headers: {
                "api-key": apiKey,
                "Content-Type": "application/json",
                "Accept": "application/json"
            },

            body: JSON.stringify({
                sender: {
                    name: senderName,
                    email: senderEmail
                },

                to: [
                    {
                        email,
                        name
                    }
                ],

                subject: "Your ScheduLogic Account Credentials",

                htmlContent: `
                    <div style="
                        font-family: Arial, sans-serif;
                        max-width: 600px;
                        margin: auto;
                        padding: 30px;
                        color: #07152f;
                    ">

                        <h2 style="color: #082b54;">
                            Welcome to ScheduLogic!
                        </h2>

                        <p>Hello ${safeName},</p>

                        <p>
                            Your ScheduLogic account has been created.
                            Below are your temporary login credentials.
                        </p>

                        <div style="
                            background: #f3f6fa;
                            padding: 20px;
                            border-radius: 8px;
                            margin: 20px 0;
                        ">

                            <p>
                                <strong>Email:</strong>
                                ${safeEmail}
                            </p>

                            <p>
                                <strong>Temporary Password:</strong>
                                ${safePassword}
                            </p>

                        </div>

                        <p>
                            For security purposes, you will be required
                            to change your temporary password when you
                            first log in.
                        </p>

                        <p>
                            Please keep your login credentials private.
                        </p>

                        <p>
                            Regards,<br />
                            <strong>
                                ScheduLogic - STI College Balagtas
                            </strong>
                        </p>

                    </div>
                `,

                textContent: `
Welcome to ScheduLogic!

Hello ${name},

Your ScheduLogic account has been created.

Email: ${email}
Temporary Password: ${password}

You must change your temporary password when you first log in.

Please keep your login credentials private.

ScheduLogic - STI College Balagtas
                `
            })
        }
    );

    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            result.message ||
            `Brevo email request failed with status ${response.status}.`
        );
    }

    return result;
};

module.exports = {
    sendTemporaryPasswordEmail
};
