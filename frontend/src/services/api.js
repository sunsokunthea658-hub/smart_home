import axios from "axios";

import { clearUser, getUser } from "./session";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000",
    headers: {
        "Content-Type": "application/json",
    },
});

// Send the login with every request
api.interceptors.request.use((config) => {
    const token = getUser()?.token;

    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
});

// The login ended: go back to the login page
api.interceptors.response.use(undefined, (error) => {
    if (error.response?.status === 401 && getUser()) {
        clearUser();
        window.location.assign("/login");
    }

    return Promise.reject(error);
});

export default api;

export const login = (email, password) =>
    api.post(
        "/api/auth/login",
        new URLSearchParams({ username: email, password }),
        { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
    ).then(res => res.data);

export const register = (user) =>
    api.post("/api/auth/register", user).then(res => res.data);

export const getDevices = () => api.get('/api/devices/').then(res => res.data);
export const createDevice = (device) => api.post('/api/devices/', device).then(res => res.data);
export const updateDevice = (id, changes) => api.put(`/api/devices/${id}`, changes).then(res => res.data);

export const getRooms = () => api.get('/api/rooms/').then(res => res.data);
export const createRoom = (room) => api.post('/api/rooms/', room).then(res => res.data);

// Turn an axios error into one short sentence for the page
export const getErrorMessage = (error) => {
    if (!error.response) {
        return 'Cannot reach the server. Check that the backend is running.';
    }

    const { detail } = error.response.data ?? {};

    if (typeof detail === 'string') return detail;
    if (Array.isArray(detail) && detail.length > 0) {
        return `${detail[0].loc?.at(-1)}: ${detail[0].msg}`;
    }

    return `The server returned an error (${error.response.status}).`;
};

// Update room
export const updateRoom = (id, room) => {
    return api.put(`/api/rooms/${id}`, room)
        .then(res => res.data);
};

// Delete room
export const deleteRoom = (id) => {
    return api.delete(`/api/rooms/${id}`)
        .then(res => res.data);
};


// Get the latest sensor reading
export const getLatestSensorReading = () => {
    return api.get('/api/sensors/latest').then(res => res.data);
};

// Get historical sensor readings
export const getSensorHistory = (limit = 50) => {
    return api.get('/api/sensors/history', {
        params: { limit }
    }).then(res => res.data);
};