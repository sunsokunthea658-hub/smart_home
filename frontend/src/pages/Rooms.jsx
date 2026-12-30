
import PanelLayout from '../layouts/PanelLayout';

const rooms = [
    {
        id: 1,
        name: 'Living Room',
        icon: 'bi-tv',
        devices: 3,
        active: 2,
        temperature: '25°C',
        color: 'blue'
    },
    {
        id: 2,
        name: 'Bedroom',
        icon: 'bi-house',
        devices: 3,
        active: 2,
        temperature: '23°C',
        color: 'purple'
    },
    {
        id: 3,
        name: 'Kitchen',
        icon: 'bi-cup-hot',
        devices: 2,
        active: 1,
        temperature: '27°C',
        color: 'orange'
    },
    {
        id: 4,
        name: 'Bathroom',
        icon: 'bi-droplet',
        devices: 1,
        active: 0,
        temperature: '26°C',
        color: 'green'
    },
    {
        id: 5,
        name: 'Front Door',
        icon: 'bi-door-closed',
        devices: 2,
        active: 2,
        temperature: '24°C',
        color: 'blue'
    },
    {
        id: 6,
        name: 'Garden',
        icon: 'bi-flower1',
        devices: 2,
        active: 1,
        temperature: '29°C',
        color: 'green'
    }
];

function Rooms() {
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

                <button className="primary-action">
                    <i className="bi bi-plus-lg"></i> Add Room
                </button>
            </div>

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
                        <h3>{rooms.reduce((sum, room) => sum + room.devices, 0)}</h3>
                    </div>
                </div>

                <div className="summary-card">
                    <div className="summary-icon purple">
                        <i className="bi bi-power"></i>
                    </div>
                    <div>
                        <small>Active Devices</small>
                        <h3>{rooms.reduce((sum, room) => sum + room.active, 0)}</h3>
                    </div>
                </div>

            </div>

            <div className="room-grid">

                {rooms.map(room => (
                    <div className="room-card" key={room.id}>

                        <div className="room-card-header">
                            <div className={`room-icon ${room.color}`}>
                                <i className={`bi ${room.icon}`}></i>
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
                            <span>
                                <i className="bi bi-thermometer-half"></i>
                                {room.temperature}
                            </span>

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

            </div>

        </PanelLayout>
    );
}

export default Rooms;
