
import { useCallback, useEffect, useRef, useState } from 'react';

import {
    createDevice,
    getDevices,
    getErrorMessage,
    getRooms,
    updateDevice
} from '../services/api';

const REFRESH_MS = 3000;

const deviceIcons = {
    Relay: 'bi-plug-fill',
    Light: 'bi-lightbulb-fill',
    Cooling: 'bi-snow',
    Fan: 'bi-fan',
    Security: 'bi-camera-video-fill',
    Entertainment: 'bi-tv-fill'
};

const emptyForm = {
    name: '',
    device_type: 'Light',
    room: ''
};

function Devices() {
    const [devices, setDevices] = useState([]);
    const [roomNames, setRoomNames] = useState([]);
    const [filter, setFilter] = useState('All');
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [actionError, setActionError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState(emptyForm);
    const [saving, setSaving] = useState(false);

    // Prevent old refresh requests from overwriting newer changes
    const changes = useRef(0);

    // Load devices
    const loadDevices = useCallback(async () => {
        const before = changes.current;

        try {
            const data = await getDevices();

            if (before === changes.current) {
                setDevices(data);
            }

            setLoadError('');
        } catch (error) {
            setLoadError(getErrorMessage(error));
        } finally {
            setLoading(false);
        }
    }, []);

    // Automatic refresh every 3 seconds
    useEffect(() => {
        const firstLoad = setTimeout(loadDevices, 0);
        const timer = setInterval(loadDevices, REFRESH_MS);

        return () => {
            clearTimeout(firstLoad);
            clearInterval(timer);
        };
    }, [loadDevices]);

    // Load room names
    useEffect(() => {
        getRooms()
            .then(rooms => setRoomNames(rooms.map(room => room.name)))
            .catch(() => {});
    }, []);

    // Update local device status
    const setStatus = (id, status) => {
        changes.current += 1;

        setDevices(current =>
            current.map(device =>
                device.id === id
                    ? { ...device, status }
                    : device
            )
        );
    };

    // Toggle device ON/OFF
    const toggleDevice = async (device) => {
        const status = !device.status;

        setActionError('');
        setStatus(device.id, status);

        try {
            await updateDevice(device.id, { status });
            changes.current += 1;
        } catch (error) {
            setStatus(device.id, device.status);

            setActionError(
                `${device.name} was not changed. ${getErrorMessage(error)}`
            );
        }
    };

    // Add new device
    const handleAdd = async (e) => {
        e.preventDefault();

        setSaving(true);
        setActionError('');

        try {
            const device = await createDevice({
                ...form,
                name: form.name.trim(),
                room: form.room.trim()
            });

            changes.current += 1;

            setDevices(current => [...current, device]);
            setForm(emptyForm);
            setShowForm(false);

        } catch (error) {
            setActionError(
                `Device not added. ${getErrorMessage(error)}`
            );
        } finally {
            setSaving(false);
        }
    };

    // Filter devices
    const filteredDevices = devices.filter(device => {
        if (filter === 'All') return true;
        if (filter === 'ON') return device.status;

        return !device.status;
    });

    const activeCount = devices.filter(
        device => device.status
    ).length;

    return (
        <div className="inner-page-content">

            {/* Page Heading */}
            <div className="page-heading">
                <div>
                    <h2>Smart Devices</h2>
                    <p>
                        Monitor and control your home devices.
                    </p>
                </div>

                <button
                    className="primary-action"
                    onClick={() => setShowForm(open => !open)}
                    aria-expanded={showForm}
                >
                    <i className={`bi ${
                        showForm ? 'bi-x-lg' : 'bi-plus-lg'
                    }`}></i>

                    {showForm ? 'Close' : 'Add Device'}
                </button>
            </div>

            {/* Error Messages */}
            {(actionError || loadError) && (
                <div className="alert alert-danger" role="alert">
                    {actionError || loadError}
                </div>
            )}

            {/* Add Device Form */}
            {showForm && (
                <form className="content-panel" onSubmit={handleAdd}>

                    <div className="settings-form-grid">

                        <div className="form-group">
                            <label htmlFor="device-name">
                                Name
                            </label>

                            <input
                                id="device-name"
                                className="form-control"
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

                        <div className="form-group">
                            <label htmlFor="device-type">
                                Type
                            </label>

                            <select
                                id="device-type"
                                className="form-control"
                                value={form.device_type}
                                onChange={e =>
                                    setForm({
                                        ...form,
                                        device_type: e.target.value
                                    })
                                }
                            >
                                {Object.keys(deviceIcons).map(type => (
                                    <option key={type} value={type}>
                                        {type}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="device-room">
                                Room
                            </label>

                            <input
                                id="device-room"
                                className="form-control"
                                list="room-names"
                                maxLength={100}
                                pattern=".*\S.*"
                                required
                                value={form.room}
                                onChange={e =>
                                    setForm({
                                        ...form,
                                        room: e.target.value
                                    })
                                }
                            />

                            <datalist id="room-names">
                                {roomNames.map((name, index) => (
                                    <option key={index} value={name} />
                                ))}
                            </datalist>
                        </div>

                    </div>

                    <button
                        className="primary-action"
                        disabled={saving}
                    >
                        {saving ? 'Saving...' : 'Save Device'}
                    </button>

                </form>
            )}

            {/* Device Statistics */}
            <div className="summary-grid">

                <div className="summary-card">
                    <div className="summary-icon blue">
                        <i className="bi bi-cpu"></i>
                    </div>

                    <div>
                        <small>Total Devices</small>
                        <h3>{devices.length}</h3>
                    </div>
                </div>

                <div className="summary-card">
                    <div className="summary-icon green">
                        <i className="bi bi-power"></i>
                    </div>

                    <div>
                        <small>Active Devices</small>
                        <h3>{activeCount}</h3>
                    </div>
                </div>

                <div className="summary-card">
                    <div className="summary-icon orange">
                        <i className="bi bi-wifi-off"></i>
                    </div>

                    <div>
                        <small>Inactive Devices</small>
                        <h3>{devices.length - activeCount}</h3>
                    </div>
                </div>

            </div>

            {/* All Devices */}
            <div className="content-panel">

                <div className="panel-toolbar">

                    <div>
                        <h5>All Devices</h5>
                        <p>Control your smart home equipment</p>
                    </div>

                    <select
                        className="filter-select"
                        value={filter}
                        onChange={e => setFilter(e.target.value)}
                    >
                        <option value="All">All Devices</option>
                        <option value="ON">Turned On</option>
                        <option value="OFF">Turned Off</option>
                    </select>

                </div>

                <div className="device-page-grid">

                    {filteredDevices.map(device => (
                        <div
                            className="smart-device-card"
                            key={device.id}
                        >

                            <div className="smart-device-top">

                                <div className="smart-device-icon">
                                    <i className={`bi ${
                                        deviceIcons[device.device_type] ?? 'bi-cpu'
                                    }`}></i>
                                </div>

                                <span className={`device-status ${
                                    device.status ? 'on' : 'off'
                                }`}>
                                    {device.status ? 'ON' : 'OFF'}
                                </span>

                            </div>

                            <h5>{device.name}</h5>

                            <p>
                                <i className="bi bi-geo-alt"></i>
                                {' '}
                                {device.room || 'No room assigned'}
                            </p>

                            <div className="smart-device-bottom">

                                <span>{device.device_type}</span>

                                <button
                                    className={`toggle-button ${
                                        device.status ? 'active' : ''
                                    }`}
                                    onClick={() => toggleDevice(device)}
                                    aria-label={`Turn ${device.name} ${
                                        device.status ? 'off' : 'on'
                                    }`}
                                >
                                    <span></span>
                                </button>

                            </div>

                        </div>
                    ))}

                    {filteredDevices.length === 0 && !loadError && (
                        <p className="empty-message">
                            {loading
                                ? 'Loading devices...'
                                : 'No devices found.'}
                        </p>
                    )}

                </div>

            </div>

        </div>
    );
}

export default Devices;
