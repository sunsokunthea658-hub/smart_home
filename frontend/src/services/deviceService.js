import api from "./api";

// Get all devices
export const getDevices = async () => {
    const response = await api.get("/api/devices/");
    return response.data;
};

// Get one device
export const getDeviceById = async (id) => {
    const response = await api.get(`/api/devices/${id}`);
    return response.data;
};

// Control device ON/OFF
export const controlDevice = async (id, status) => {
    const response = await api.patch(
        `/api/devices/${id}/control`,
        null,
        {
            params: {
                status: status
            }
        }
    );

    return response.data;
};