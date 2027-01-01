
import { useState } from 'react';

import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
} from 'chart.js';

import { Line } from 'react-chartjs-2';

// Register Chart.js plugins
ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

function SensorCharts({ sensorHistory = [] }) {

    // 1. Date filter state - MUST be declared first
    const [dateFilter, setDateFilter] = useState('all');

    // 2. Prepare readings (oldest first)
    const readings = [...sensorHistory].reverse();

    // 3. Filter sensor readings
    const now = new Date();

    const filteredReadings = readings.filter(reading => {

        if (dateFilter === 'all') return true;

        if (!reading.created_at) return false;

        const readingDate = new Date(reading.created_at);

        if (Number.isNaN(readingDate.getTime())) return false;

        if (dateFilter === 'today') {
            return readingDate.toDateString() === now.toDateString();
        }

        const days = dateFilter === '7days' ? 7 : 30;

        const startDate = new Date(now);
        startDate.setDate(now.getDate() - days);

        return readingDate >= startDate && readingDate <= now;
    });

    // 4. Chart labels
    const labels = filteredReadings.map((reading, index) => {
        if (reading.created_at) {
            return new Date(reading.created_at).toLocaleString();
        }

        return `Reading ${index + 1}`;
    });

    // 5. Temperature data
    const temperatureData = {
        labels,
        datasets: [
            {
                label: 'Temperature (°C)',
                data: filteredReadings.map(item => item.temperature),
                borderColor: '#f97316',
                backgroundColor: 'rgba(249, 115, 22, 0.15)',
                tension: 0.4,
                fill: true
            }
        ]
    };

    // 6. Humidity data
    const humidityData = {
        labels,
        datasets: [
            {
                label: 'Humidity (%)',
                data: filteredReadings.map(item => item.humidity),
                borderColor: '#0d6efd',
                backgroundColor: 'rgba(13, 110, 253, 0.15)',
                tension: 0.4,
                fill: true
            }
        ]
    };

    // 7. Motion data
    const motionData = {
        labels,
        datasets: [
            {
                label: 'Motion Detected',
                data: filteredReadings.map(item => item.motion ? 1 : 0),
                borderColor: '#198754',
                backgroundColor: 'rgba(25, 135, 84, 0.15)',
                stepped: true,
                fill: true
            }
        ]
    };

    // 8. Solar voltage data
    const solarData = {
        labels,
        datasets: [
            {
                label: 'Solar Voltage (V)',
                data: filteredReadings.map(item => item.solar_voltage),
                borderColor: '#ffc107',
                backgroundColor: 'rgba(255, 193, 7, 0.15)',
                tension: 0.4,
                fill: true
            }
        ]
    };

    // 9. General chart options
    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: true,
                position: 'top'
            }
        },
        scales: {
            y: {
                beginAtZero: false
            }
        }
    };

    // 10. Empty state
    if (!filteredReadings.length) {
        return (
            <div>
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">
                    <div>
                        <h5 className="fw-bold mb-1">Sensor History</h5>
                        <p className="text-muted mb-0">
                            Showing 0 sensor readings
                        </p>
                    </div>

                    <select
                        className="form-select"
                        style={{ width: '180px' }}
                        value={dateFilter}
                        onChange={(e) => setDateFilter(e.target.value)}
                    >
                        <option value="today">Today</option>
                        <option value="7days">Last 7 Days</option>
                        <option value="30days">Last 30 Days</option>
                        <option value="all">All Time</option>
                    </select>
                </div>

                <div className="alert alert-info">
                    No sensor readings found for this date range.
                </div>
            </div>
        );
    }

    // 11. Display charts
    return (
        <div>

            {/* Date Filter */}
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">

                <div>
                    <h5 className="fw-bold mb-1">Sensor History</h5>
                    <p className="text-muted mb-0">
                        Showing {filteredReadings.length} sensor readings
                    </p>
                </div>

                <select
                    className="form-select"
                    style={{ width: '180px' }}
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                >
                    <option value="today">Today</option>
                    <option value="7days">Last 7 Days</option>
                    <option value="30days">Last 30 Days</option>
                    <option value="all">All Time</option>
                </select>

            </div>

            <div className="row g-4">

                {/* Temperature Chart */}
                <div className="col-lg-6">
                    <div className="card border-0 shadow-sm p-4">
                        <h5 className="fw-bold mb-3">
                            <i className="bi bi-thermometer-half text-warning me-2"></i>
                            Temperature History
                        </h5>

                        <div style={{ height: '300px' }}>
                            <Line data={temperatureData} options={options} />
                        </div>
                    </div>
                </div>

                {/* Humidity Chart */}
                <div className="col-lg-6">
                    <div className="card border-0 shadow-sm p-4">
                        <h5 className="fw-bold mb-3">
                            <i className="bi bi-droplet text-primary me-2"></i>
                            Humidity History
                        </h5>

                        <div style={{ height: '300px' }}>
                            <Line data={humidityData} options={options} />
                        </div>
                    </div>
                </div>

                {/* Motion Detection Chart */}
                <div className="col-lg-6">
                    <div className="card border-0 shadow-sm p-4">
                        <h5 className="fw-bold mb-3">
                            <i className="bi bi-person-walking text-success me-2"></i>
                            Motion Detection History
                        </h5>

                        <div style={{ height: '300px' }}>
                            <Line
                                data={motionData}
                                options={{
                                    ...options,
                                    scales: {
                                        y: {
                                            min: 0,
                                            max: 1,
                                            ticks: {
                                                stepSize: 1,
                                                callback: value =>
                                                    value === 1
                                                        ? 'Detected'
                                                        : 'Not Detected'
                                            }
                                        }
                                    }
                                }}
                            />
                        </div>
                    </div>
                </div>

                {/* Solar Voltage Chart */}
                <div className="col-lg-6">
                    <div className="card border-0 shadow-sm p-4">
                        <h5 className="fw-bold mb-3">
                            <i className="bi bi-sun text-warning me-2"></i>
                            Solar Voltage History
                        </h5>

                        <div style={{ height: '300px' }}>
                            <Line data={solarData} options={options} />
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}

export default SensorCharts;
