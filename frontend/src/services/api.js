import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
    timeout: 8000
});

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
