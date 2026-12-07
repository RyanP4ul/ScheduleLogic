import api from "./api";

export const getUsers = async () => {
    return api("/users");
};