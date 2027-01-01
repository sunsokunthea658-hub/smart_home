import api from "./api";

// Get all rooms
export const getRooms = async () => {
    const response = await api.get("/api/rooms/");
    return response.data;
};

// Create a room
export const createRoom = async (roomData) => {
    const response = await api.post("/api/rooms/", roomData);
    return response.data;
};

// Get one room
export const getRoomById = async (id) => {
    const response = await api.get(`/api/rooms/${id}`);
    return response.data;
};