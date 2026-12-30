
import PanelLayout from '../layouts/PanelLayout';

const weeklyData = [
    { day: 'Mon', value: 55 },
    { day: 'Tue', value: 75 },
    { day: 'Wed', value: 45 },
    { day: 'Thu', value: 90 },
    { day: 'Fri', value: 65 },
    { day: 'Sat', value: 80 },
    { day: 'Sun', value: 50 }
];

function Analytics() {
    const maxValue = Math.max(...weeklyData.map(item => item.value));

    return (
        <PanelLayout
            title="Analytics"
            subtitle="Monitor your smart home performance"
        >

            <div className="page-heading">
                <div>
                    <h2>Analytics Overview</h2>
                    <p>Understand your energy usage and device activity.</p>
                </div>

                <select className="filter-select">
                    <option>This Week</option>
                    <option>This Month</option>
                    <option>This Year</option>
                </select>
            </div>

            <div className="summary-grid">

                <div className="summary-card">
                    <div className="summary-icon blue">
                        <i className="bi bi-lightning-charge"></i>
                    </div>
                    <div>
                        <small>Total Energy Usage</small>
                        <h3>156.8 <small>kWh</small></h3>
                    </div>
                </div>

                <div className="summary-card">
                    <div className="summary-icon green">
                        <i className="bi bi-currency-dollar"></i>
                    </div>
                    <div>
                        <small>Estimated Cost</small>
                        <h3>$18.50</h3>
                    </div>
                </div>

                <div className="summary-card">
                    <div className="summary-icon purple">
                        <i className="bi bi-graph-down-arrow"></i>
                    </div>
                    <div>
                        <small>Energy Saved</small>
                        <h3>12.5%</h3>
                    </div>
                </div>

            </div>

            <div className="analytics-grid">

                <div className="content-panel analytics-chart-panel">

                    <div className="panel-toolbar">
                        <div>
                            <h5>Weekly Energy Consumption</h5>
                            <p>Energy usage throughout the week</p>
                        </div>
                    </div>

                    <div className="analytics-chart">

                        {weeklyData.map(item => (
                            <div className="analytics-column" key={item.day}>

                                <span className="chart-value">
                                    {item.value}
                                </span>

                                <div className="analytics-bar-area">
                                    <div
                                        className="analytics-bar"
                                        style={{
                                            height: `${item.value / maxValue * 100}%`
                                        }}
                                    ></div>
                                </div>

                                <small>{item.day}</small>

                            </div>
                        ))}

                    </div>

                </div>

                <div className="content-panel">

                    <div className="panel-toolbar">
                        <div>
                            <h5>Device Status</h5>
                            <p>Current device overview</p>
                        </div>
                    </div>

                    <div className="device-analytics-item">
                        <div>
                            <span className="status-dot green-dot"></span>
                            Online Devices
                        </div>
                        <strong>08</strong>
                    </div>

                    <div className="device-analytics-item">
                        <div>
                            <span className="status-dot orange-dot"></span>
                            Offline Devices
                        </div>
                        <strong>04</strong>
                    </div>

                    <div className="device-analytics-item">
                        <div>
                            <span className="status-dot blue-dot"></span>
                            Total Devices
                        </div>
                        <strong>12</strong>
                    </div>

                    <div className="analytics-tip">
                        <i className="bi bi-lightbulb-fill"></i>
                        <div>
                            <strong>Energy Saving Tip</strong>
                            <p>Turn off unused devices to reduce energy consumption.</p>
                        </div>
                    </div>

                </div>

            </div>

            <div className="content-panel analytics-insight">
                <h5>Energy Insights</h5>
                <p>
                    Your highest energy usage this week was on Thursday.
                    Consider checking devices that consume more electricity
                    during that day.
                </p>
            </div>

        </PanelLayout>
    );
}

export default Analytics;
