import { useCallback, useEffect, useState } from 'react';
import PanelLayout from '../layouts/PanelLayout';
import { createRoom, getDevices, getErrorMessage, getRooms } from '../services/api';

const colors = ['blue', 'purple', 'orange', 'green'];

const roomIcons = [
    { value: 'bi-tv', label: 'Living room' },
    { value: 'bi-house', label: 'Bedroom' },
    { value: 'bi-cup-hot', label: 'Kitchen' },
    { value: 'bi-droplet', label: 'Bathroom' },
    { value: 'bi-door-closed', label: 'Door' },
    { value: 'bi-flower1', label: 'Garden' }
];

const emptyForm = { name: '', description: '', icon: 'bi-house' };

const sameName = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

function Rooms() {
    const [roomList, setRoomList] = useState([]);
    const [devices, setDevices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);

    const loadRooms = useCallback(async () => {
        try {
            const [roomData, deviceData] = await Promise.all([getRooms(), getDevices()]);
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
        const firstLoad = setTimeout(loadRooms, 0);
        return () => clearTimeout(firstLoad);
    }, [loadRooms]);

    const handleAdd = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError('');

        try {
            const room = await createRoom({
                name: form.name.trim(),
                description: form.description.trim() || null,
                icon: form.icon
            });
            setRoomList(current => [...current, room]);
            setForm(emptyForm);
            setShowForm(false);
        } catch (err) {
            setError(`Room not added. ${getErrorMessage(err)}`);
        } finally {
            setSaving(false);
        }
    };

    // Devices store the room name, so match rooms and devices by name
    const rooms = roomList.map((room, index) => {
        const roomDevices = devices.filter(device => sameName(device.room, room.name));

        return {
            ...room,
            color: colors[index % colors.length],
            devices: roomDevices.length,
            active: roomDevices.filter(device => device.status).length
        };
    });

    return (
        <PanelLayout
            title="Rooms"
            subtitle="Manage your smart home rooms"
        >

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
                    <i className={`bi ${showForm ? 'bi-x-lg' : 'bi-plus-lg'}`}></i>
                    {showForm ? 'Close' : 'Add Room'}
                </button>
            </div>

            {error && (
                <div className="alert alert-danger" role="alert">
                    {error}
                </div>
            )}

            {showForm && (
                <form className="content-panel" onSubmit={handleAdd}>
                    <div className="settings-form-grid">
                        <div className="form-group">
                            <label htmlFor="room-name">Name</label>
                            <input
                                id="room-name"
                                className="form-control"
                                maxLength={100}
                                pattern=".*\S.*"
                                required
                                value={form.name}
                                onChange={e => setForm({ ...form, name: e.target.value })}
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="room-icon">Icon</label>
                            <select
                                id="room-icon"
                                className="form-control"
                                value={form.icon}
                                onChange={e => setForm({ ...form, icon: e.target.value })}
                            >
                                {roomIcons.map(icon => (
                                    <option key={icon.value} value={icon.value}>{icon.label}</option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="room-description">Description (optional)</label>
                            <input
                                id="room-description"
                                className="form-control"
                                maxLength={255}
                                value={form.description}
                                onChange={e => setForm({ ...form, description: e.target.value })}
                            />
                        </div>
                    </div>

                    <button className="primary-action" disabled={saving}>
                        {saving ? 'Saving...' : 'Save Room'}
                    </button>
                </form>
            )}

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
                        <h3>{devices.filter(device => device.status).length}</h3>
                    </div>
                </div>

            </div>

            <div className="room-grid">

                {rooms.map(room => (
                    <div className="room-card" key={room.id}>

                        <div className="room-card-header">
                            <div className={`room-icon ${room.color}`}>
                                <i className={`bi ${room.icon || 'bi-house'}`}></i>
                            </div>

                            <button className="room-more-btn">
                                <i className="bi bi-three-dots"></i>
                            </button>
                        </div>

                        <h5>{room.name}</h5>

                        <p>
                            <i className="bi bi-cpu"></i>
                            {room.devices} Devices
                        </p>

                        <div className="room-details">
                            <span>{room.description}</span>

                            <span className="room-active">
                                {room.active} Active
                            </span>
                        </div>

                        <div className="room-progress">
                            <div
                                style={{
                                    width: `${room.devices ? room.active / room.devices * 100 : 0}%`
                                }}
                            ></div>
                        </div>

                        <button className="room-view-btn">
                            View Room <i className="bi bi-arrow-right"></i>
                        </button>

                    </div>
                ))}

                {rooms.length === 0 && !error && (
                    <p className="empty-message">
                        {loading ? 'Loading rooms...' : 'No rooms yet. Add your first room.'}
                    </p>
                )}

            </div>

        </PanelLayout>
    );
}

export default Rooms;
