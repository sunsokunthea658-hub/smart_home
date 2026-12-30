
import { useState } from 'react';
import PanelLayout from '../layouts/PanelLayout';

const initialDevices = [
    {
        id: 1,
        name: 'Living Room Light',
        room: 'Living Room',
        type: 'Light',
        icon: 'bi-lightbulb-fill',
        status: true
    },
    {
        id: 2,
        name: 'Air Conditioner',
        room: 'Bedroom',
        type: 'Cooling',
        icon: 'bi-snow',
        status: true
    },
    {
        id: 3,
        name: 'Smart Fan',
        room: 'Kitchen',
        type: 'Fan',
        icon: 'bi-fan',
        status: false
    },
    {
        id: 4,
        name: 'Security Camera',
        room: 'Front Door',
        type: 'Security',
        icon: 'bi-camera-video-fill',
        status: true
    },
    {
        id: 5,
        name: 'Smart TV',
        room: 'Living Room',
        type: 'Entertainment',
        icon: 'bi-tv-fill',
        status: false
    },
    {
        id: 6,
        name: 'Bedroom Light',
        room: 'Bedroom',
        type: 'Light',
        icon: 'bi-lightbulb-fill',
        status: true
    }
];

function Devices() {
    const [devices, setDevices] = useState(initialDevices);
    const [filter, setFilter] = useState('All');

    const toggleDevice = (id) => {
        setDevices(current =>
            current.map(device =>
                device.id === id
                    ? { ...device, status: !device.status }
                    : device
            )
        );
    };

    const filteredDevices = devices.filter(device => {
        if (filter === 'All') return true;
        if (filter === 'ON') return device.status;
        return !device.status;
    });

    const activeCount = devices.filter(device => device.status).length;

    return (
        <PanelLayout
            title="Devices"
            subtitle="Manage your connected smart devices"
        >

            <div className="page-heading">
                <div>
                    <h2>Smart Devices</h2>
                    <p>Monitor and control your home devices.</p>
                </div>

                <button className="primary-action">
                    <i className="bi bi-plus-lg"></i> Add Device
                </button>
            </div>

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
                        <div className="smart-device-card" key={device.id}>

                            <div className="smart-device-top">
                                <div className="smart-device-icon">
                                    <i className={`bi ${device.icon}`}></i>
                                </div>

                                <span className={`device-status ${device.status ? 'on' : 'off'}`}>
                                    {device.status ? 'ONLINE' : 'OFF'}
                                </span>
                            </div>

                            <h5>{device.name}</h5>
                            <p>
                                <i className="bi bi-geo-alt"></i> {device.room}
                            </p>

                            <div className="smart-device-bottom">
                                <span>{device.type}</span>

                                <button
                                    className={`toggle-button ${device.status ? 'active' : ''}`}
                                    onClick={() => toggleDevice(device.id)}
                                    aria-label={`Turn ${device.name} ${device.status ? 'off' : 'on'}`}
                                >
                                    <span></span>
                                </button>
                            </div>

                        </div>
                    ))}

                    {filteredDevices.length === 0 && (
                        <p className="empty-message">
                            No devices found.
                        </p>
                    )}

                </div>

            </div>

        </PanelLayout>
    );
}

export default Devices;
