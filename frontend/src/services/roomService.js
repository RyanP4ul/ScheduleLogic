import api from "./api";

export const getRooms = async () => {
    return api("/rooms");
};

export const getRoomById = async (id) => {
    return api(`/rooms/${id}`);
};

export const createRoom = async (roomData) => {
    return api("/rooms", {
        method: "POST",
        body: JSON.stringify(roomData)
    });
};

export const updateRoom = async (
    id,
    roomData
) => {
    return api(`/rooms/${id}`, {
        method: "PATCH",
        body: JSON.stringify(roomData)
    });
};

export const deleteRoom = async (id) => {
    return api(`/rooms/${id}`, {
        method: "DELETE"
    });
};