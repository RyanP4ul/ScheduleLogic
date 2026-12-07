import api from "./api";


// ============================================================
// LOGIN
// ============================================================

export const login = async (
    email,
    password
) => {

    return api("/auth/login", {

        method: "POST",

        body: JSON.stringify({
            email,
            password
        })

    });

};

// ============================================================
// CHANGE PASSWORD
// ============================================================

export const changePassword = async (
    currentPassword,
    newPassword
) => {
    return api("/auth/change-password", {
        method: "PATCH",
        body: JSON.stringify({
            currentPassword,
            newPassword
        })
    });
};

// ============================================================
// GET CURRENT USER
// ============================================================

export const getCurrentUser = async () => {

    const data =
        await api("/auth/me");

    return data.user;

};

// ============================================================
// SAVE TOKEN
// ============================================================

export const saveToken = (
    token,
    rememberMe = false
) => {

    localStorage.removeItem("token");

    sessionStorage.removeItem("token");


    if (rememberMe) {

        localStorage.setItem(
            "token",
            token
        );

    } else {

        sessionStorage.setItem(
            "token",
            token
        );

    }

};


// ============================================================
// GET TOKEN
// ============================================================

export const getToken = () => {

    return (
        localStorage.getItem("token") ||
        sessionStorage.getItem("token")
    );

};


// ============================================================
// LOGOUT
// ============================================================

export const logout = () => {

    localStorage.removeItem("token");

    sessionStorage.removeItem("token");

};