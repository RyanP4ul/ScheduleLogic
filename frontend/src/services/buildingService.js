import api from "./api";

export const getBuildings = async () => {
    return api("/buildings");
};

export const getBuildingById = async (id) => {
    return api(`/buildings/${id}`);
};

export const createBuilding = async (buildingData) => {
    return api("/buildings", {
        method: "POST",
        body: JSON.stringify(buildingData)
    });
};

export const updateBuilding = async (
    id,
    buildingData
) => {
    return api(`/buildings/${id}`, {
        method: "PATCH",
        body: JSON.stringify(buildingData)
    });
};

export const deleteBuilding = async (id) => {
    return api(`/buildings/${id}`, {
        method: "DELETE"
    });
};