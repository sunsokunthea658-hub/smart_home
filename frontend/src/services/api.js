import axios from "axios";

const api = axios.create({
    baseURL: "http://127.0.0.1:8000",
    headers: {
        "Content-Type": "application/json",
    },
});



export default api;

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

const handleSubmit = async (e) => {
    e.preventDefault();

    setSaving(true);
    setError('');

    const roomData = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        icon: form.icon
    };

    try {
        if (editingRoomId !== null) {
            await updateRoom(editingRoomId, roomData);
        } else {
            await createRoom(roomData);
        }

        await loadRooms();

        setForm(emptyForm);
        setEditingRoomId(null);
        setShowForm(false);

    } catch (err) {
        console.error("Room update error:", err.response?.data || err);
        setError(getErrorMessage(err));
    } finally {
        setSaving(false);
    }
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