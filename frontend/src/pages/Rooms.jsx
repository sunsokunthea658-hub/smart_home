
import { useNavigate } from 'react-router-dom';
import { useCallback, useEffect, useState } from 'react';

import {
    createRoom,
    updateRoom,
    deleteRoom,
    getDevices,
    getErrorMessage,
    getRooms
} from '../services/api';

const colors = ['blue', 'purple', 'orange', 'green'];

const roomIcons = [
    { value: 'bi-tv', label: 'Living room' },
    { value: 'bi-house', label: 'Bedroom' },
    { value: 'bi-cup-hot', label: 'Kitchen' },
    { value: 'bi-droplet', label: 'Bathroom' },
    { value: 'bi-door-closed', label: 'Door' },
    { value: 'bi-flower1', label: 'Garden' }
];

const emptyForm = {
    name: '',
    description: '',
    icon: 'bi-house'
};

function Rooms() {
    const [roomList, setRoomList] = useState([]);
    const [devices, setDevices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);
    const [editingRoomId, setEditingRoomId] = useState(null);

    const navigate = useNavigate();

    // Load rooms and devices
    const loadRooms = useCallback(async () => {
        try {
            const [roomData, deviceData] = await Promise.all([
                getRooms(),
                getDevices()
            ]);

            setRoomList(roomData);
            setDevices(deviceData);
            setError('');
        } catch (err) {
            setError(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadRooms();
    }, [loadRooms]);

    // Create or update room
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
            console.error('Room update error:', err.response?.data || err);
            setError(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    // Edit room
    const handleEdit = (room) => {
        setEditingRoomId(room.id);

        setForm({
            name: room.name || '',
            description: room.description || '',
            icon: room.icon || 'bi-house'
        });

        setShowForm(true);
    };

    // Delete room
    const handleDelete = async (room) => {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${room.name}"?`
        );

        if (!confirmed) return;

        try {
            setError('');

            await deleteRoom(room.id);
            await loadRooms();

        } catch (err) {
            setError(getErrorMessage(err));
        }
    };

    // Calculate room device statistics
    const rooms = roomList.map((room, index) => {
        const roomDevices = devices.filter(
            device => Number(device.room_id) === Number(room.id)
        );

        return {
            ...room,
            color: colors[index % colors.length],
            devices: roomDevices.length,
            active: roomDevices.filter(device => device.status).length
        };
    });

    const activeDevices = devices.filter(
        device => device.status
    ).length;

    return (
        <div className="rooms-page">

            {/* Page Heading */}
            <div className="page-heading">
                <div>
                    <h2>My Rooms</h2>
                    <p>Organize and monitor devices by room.</p>
                </div>

                <button
                    className="primary-action"
                    onClick={() => setShowForm(open => !open)}
                    aria-expanded={showForm}
                >
                    <i className={`bi ${
                        showForm ? 'bi-x-lg' : 'bi-plus-lg'
                    }`}></i>

                    {showForm ? 'Close' : 'Add Room'}
                </button>
            </div>

            {/* Error Message */}
            {error && (
                <div className="alert alert-danger" role="alert">
                    {error}
                </div>
            )}

            {/* Create / Edit Room Form */}
            {showForm && (
                <form
                    className="content-panel"
                    onSubmit={handleSubmit}
                >
                    <h5 className="mb-3">
                        {editingRoomId ? 'Edit Room' : 'Create New Room'}
                    </h5>

                    <div className="settings-form-grid">

                        {/* Room Name */}
                        <div className="form-group">
                            <label htmlFor="room-name">Name</label>

                            <input
                                id="room-name"
                                type="text"
                                className="form-control"
                                placeholder="Enter room name"
                                maxLength={100}
                                pattern=".*\S.*"
                                required
                                value={form.name}
                                onChange={e =>
                                    setForm({
                                        ...form,
                                        name: e.target.value
                                    })
                                }
                            />
                        </div>

                        {/* Room Icon */}
                        <div className="form-group">
                            <label htmlFor="room-icon">Icon</label>

                            <select
                                id="room-icon"
                                className="form-control"
                                value={form.icon}
                                onChange={e =>
                                    setForm({
                                        ...form,
                                        icon: e.target.value
                                    })
                                }
                            >
                                {roomIcons.map(icon => (
                                    <option
                                        key={icon.value}
                                        value={icon.value}
                                    >
                                        {icon.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        {/* Description */}
                        <div className="form-group">
                            <label htmlFor="room-description">
                                Description (optional)
                            </label>

                            <input
                                id="room-description"
                                type="text"
                                className="form-control"
                                placeholder="Enter room description"
                                maxLength={255}
                                value={form.description}
                                onChange={e =>
                                    setForm({
                                        ...form,
                                        description: e.target.value
                                    })
                                }
                            />
                        </div>

                    </div>

                    {/* Form Actions */}
                    <div className="d-flex gap-2 mt-3">

                        <button
                            type="submit"
                            className="primary-action"
                            disabled={saving}
                        >
                            <i className={`bi ${
                                editingRoomId
                                    ? 'bi-check-lg'
                                    : 'bi-plus-lg'
                            }`}></i>

                            {saving
                                ? 'Saving...'
                                : editingRoomId
                                    ? 'Update Room'
                                    : 'Save Room'
                            }
                        </button>

                        <button
                            type="button"
                            className="btn btn-outline-secondary"
                            disabled={saving}
                            onClick={() => {
                                setShowForm(false);
                                setEditingRoomId(null);
                                setForm(emptyForm);
                            }}
                        >
                            Cancel
                        </button>

                    </div>
                </form>
            )}

            {/* Summary Cards */}
            <div className="summary-grid">

                <div className="summary-card">
                    <div className="summary-icon blue">
                        <i className="bi bi-house"></i>
                    </div>

                    <div>
                        <small>Total Rooms</small>
                        <h3>{rooms.length}</h3>
                    </div>
                </div>

                <div className="summary-card">
                    <div className="summary-icon green">
                        <i className="bi bi-cpu"></i>
                    </div>

                    <div>
                        <small>Total Devices</small>
                        <h3>{devices.length}</h3>
                    </div>
                </div>

                <div className="summary-card">
                    <div className="summary-icon purple">
                        <i className="bi bi-power"></i>
                    </div>

                    <div>
                        <small>Active Devices</small>
                        <h3>{activeDevices}</h3>
                    </div>
                </div>

            </div>

            {/* Room Cards */}
            <div className="room-grid">

                {rooms.map(room => (
                    <div
                        className="room-card"
                        key={room.id}
                    >

                        <div className="room-card-header">

                            <div className={`room-icon ${room.color}`}>
                                <i className={`bi ${
                                    room.icon || 'bi-house'
                                }`}></i>
                            </div>

                            {/* Edit and Delete */}
                            <div className="d-flex gap-2">

                                <button
                                    type="button"
                                    className="btn btn-sm btn-outline-primary"
                                    onClick={() => handleEdit(room)}
                                    title="Edit Room"
                                >
                                    <i className="bi bi-pencil"></i>
                                </button>

                                <button
                                    type="button"
                                    className="btn btn-sm btn-outline-danger"
                                    onClick={() => handleDelete(room)}
                                    title="Delete Room"
                                >
                                    <i className="bi bi-trash"></i>
                                </button>

                            </div>
                        </div>

                        <h5>{room.name}</h5>

                        <p>
                            <i className="bi bi-cpu"></i>
                            {' '}{room.devices} Devices
                        </p>

                        <div className="room-details">
                            <span>{room.description}</span>

                            <span className="room-active">
                                {room.active} Active
                            </span>
                        </div>

                        {/* Device Activity Progress */}
                        <div className="room-progress">
                            <div
                                style={{
                                    width: `${
                                        room.devices
                                            ? (room.active / room.devices) * 100
                                            : 0
                                    }%`
                                }}
                            ></div>
                        </div>

                        {/* View Room */}
                        <button
                            className="room-view-btn"
                            onClick={() => navigate(`/rooms/${room.id}`)}
                        >
                            View Room
                            <i className="bi bi-arrow-right"></i>
                        </button>

                    </div>
                ))}

                {rooms.length === 0 && (
                    <p className="empty-message">
                        {loading
                            ? 'Loading rooms...'
                            : error
                                ? 'Unable to load rooms.'
                                : 'No rooms yet. Add your first room.'
                        }
                    </p>
                )}

            </div>

        </div>
    );
}

export default Rooms;
