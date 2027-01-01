
import { useNavigate } from 'react-router-dom';
import DeviceList from '../components/devices/DeviceList';
import '../styles/dashboard.css';

function Dashboard() {
    const navigate = useNavigate();

    // Weekly energy consumption (temporary static data)
    const energyData = [
        { day: 'Mon', value: 55 },
        { day: 'Tue', value: 75 },
        { day: 'Wed', value: 45 },
        { day: 'Thu', value: 90 },
        { day: 'Fri', value: 65 },
        { day: 'Sat', value: 80 },
        { day: 'Sun', value: 50 }
    ];

    return (
        <div className="dashboard-content">

            {/* Welcome Section */}
            <section className="dashboard-intro">
                <div>
                    <h2>Good Morning, Admin! 👋</h2>
                    <p>
                        Here's what's happening in your smart home today.
                    </p>
                </div>

                <span className="system-status">
                    <span></span>
                    System Online
                </span>
            </section>

            {/* Statistics */}
            <section className="stats-grid">

                <div className="stat-card">
                    <div className="stat-icon blue">
                        <i className="bi bi-cpu"></i>
                    </div>

                    <p>Total Devices</p>
                    <h3>12</h3>
                    <small>All registered devices</small>
                </div>

                <div className="stat-card">
                    <div className="stat-icon green">
                        <i className="bi bi-power"></i>
                    </div>

                    <p>Active Devices</p>
                    <h3>08</h3>
                    <small>Currently switched on</small>
                </div>

                <div className="stat-card">
                    <div className="stat-icon orange">
                        <i className="bi bi-wifi-off"></i>
                    </div>

                    <p>Offline Devices</p>
                    <h3>04</h3>
                    <small>Not currently connected</small>
                </div>

                <div className="stat-card">
                    <div className="stat-icon purple">
                        <i className="bi bi-lightning-charge"></i>
                    </div>

                    <p>Energy Usage</p>
                    <h3>
                        24.5 <small>kWh</small>
                    </h3>
                    <small>Today's consumption</small>
                </div>

            </section>

            {/* Devices and Energy */}
            <section className="dashboard-grid">

                {/* Devices */}
                <div className="dashboard-panel">

                    <div className="panel-header">
                        <div>
                            <h5>My Devices</h5>
                            <p>Monitor your connected devices</p>
                        </div>
                    </div>

                    <DeviceList />

                </div>

                {/* Energy Consumption */}
                <div className="dashboard-panel">

                    <div className="panel-header">
                        <div>
                            <h5>Energy Consumption</h5>
                            <p>Weekly energy usage</p>
                        </div>

                        <i className="bi bi-three-dots"></i>
                    </div>

                    <div className="energy-total">
                        <h2>
                            156.8 <span>kWh</span>
                        </h2>

                        <small>Weekly consumption</small>
                    </div>

                    <div className="energy-chart">

                        {energyData.map((item) => (
                            <div
                                className="chart-column"
                                key={item.day}
                            >
                                <div className="chart-bar-area">
                                    <div
                                        className="chart-bar"
                                        style={{
                                            height: `${item.value}%`
                                        }}
                                    ></div>
                                </div>

                                <small>{item.day}</small>
                            </div>
                        ))}

                    </div>
                </div>

            </section>

            {/* Recent Activity */}
            <section className="dashboard-panel activity-panel">

                <div className="panel-header">
                    <div>
                        <h5>Recent Activity</h5>
                        <p>Latest smart home activities</p>
                    </div>

                    <button
                        className="view-all-btn"
                        onClick={() => navigate('/notifications')}
                    >
                        View All
                    </button>
                </div>

                <div className="activity-item">
                    <i className="bi bi-lightbulb-fill activity-light"></i>

                    <div>
                        <strong>Living Room Light turned on</strong>
                        <small>Living Room · Today</small>
                    </div>

                    <span>10:30 AM</span>
                </div>

                <div className="activity-item">
                    <i className="bi bi-snow activity-ac"></i>

                    <div>
                        <strong>Air Conditioner turned on</strong>
                        <small>Bedroom · Today</small>
                    </div>

                    <span>09:45 AM</span>
                </div>

                <div className="activity-item">
                    <i className="bi bi-camera-video-fill activity-camera"></i>

                    <div>
                        <strong>Security Camera connected</strong>
                        <small>Front Door · Today</small>
                    </div>

                    <span>08:20 AM</span>
                </div>

            </section>

            {/* Footer */}
            <footer className="dashboard-footer">
                <p>© 2026 SmartHome. All rights reserved.</p>

                <span>
                    <i className="bi bi-shield-check"></i>
                    Smart Home Automation System
                </span>
            </footer>

        </div>
    );
}

export default Dashboard;
