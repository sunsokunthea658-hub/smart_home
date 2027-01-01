
import { useEffect, useState } from 'react';

import SensorCharts from '../components/analytics/SensorCharts';
import LiveMonitoring from '../components/analytics/LiveMonitoring';
import SensorAlerts from '../components/analytics/SensorAlerts';

import {
    getDevices,
    getRooms,
    getSensorHistory,
    getErrorMessage
} from '../services/api';

function Analytics() {
    const [devices, setDevices] = useState([]);
    const [rooms, setRooms] = useState([]);
    const [sensor, setSensor] = useState(null);
    const [sensorHistory, setSensorHistory] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Initial data loading and automatic refresh
    useEffect(() => {
        let isMounted = true;
        let interval;

        const loadAnalytics = async () => {
            try {
                const [
                    deviceResult,
                    roomResult,
                    historyResult
                ] = await Promise.all([
                    getDevices(),
                    getRooms(),
                    getSensorHistory(50)
                ]);

                if (!isMounted) return;

                setDevices(deviceResult);
                setRooms(roomResult);
                setSensorHistory(historyResult);
                setSensor(historyResult[0] || null);
                setError('');

            } catch (err) {
                if (isMounted) {
                    setError(getErrorMessage(err));
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        // Refresh live sensor and device data
        const refreshLiveData = async () => {
            try {
                const [deviceResult, historyResult] = await Promise.all([
                    getDevices(),
                    getSensorHistory(50)
                ]);

                if (!isMounted) return;

                setDevices(deviceResult);
                setSensorHistory(historyResult);
                setSensor(historyResult[0] || null);
                setError('');

            } catch (err) {
                if (isMounted) {
                    console.error('Analytics refresh error:', err);
                    setError(getErrorMessage(err));
                }
            }
        };

        const startMonitoring = async () => {
            await loadAnalytics();

            if (isMounted) {
                interval = setInterval(refreshLiveData, 5000);
            }
        };

        startMonitoring();

        return () => {
            isMounted = false;
            clearInterval(interval);
        };
    }, []);

    // Device statistics
    const totalDevices = devices.length;

    const onlineDevices = devices.filter(
        device => device.status === true
    ).length;

    const offlineDevices = totalDevices - onlineDevices;

    const totalRooms = rooms.length;

    const onlinePercentage = totalDevices
        ? Math.round((onlineDevices / totalDevices) * 100)
        : 0;

    // Loading state
    if (loading) {
        return (
            <div className="container-fluid py-5 text-center">
                <div className="spinner-border text-primary"></div>
                <p className="mt-2">Loading analytics...</p>
            </div>
        );
    }

    return (
        <div className="container-fluid">

            {/* Page Header */}
            <div className="mb-4">
                <h2 className="fw-bold">Analytics</h2>

                <p className="text-muted">
                    Monitor your smart home devices and sensor conditions.
                </p>
            </div>

            {/* Error Message */}
            {error && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            {/* Live Monitoring */}
            <LiveMonitoring
                sensor={sensor}
                devices={devices}
            />

            {/* Sensor Alerts */}
            <SensorAlerts sensor={sensor} />

            {/* Summary Cards */}
            <div className="row g-3 mb-4">

                <div className="col-md-4">
                    <div className="card border-0 shadow-sm p-3">
                        <p className="text-muted mb-1">
                            Total Devices
                        </p>

                        <h3 className="fw-bold">
                            {totalDevices}
                        </h3>

                        <i className="bi bi-cpu fs-3 text-primary"></i>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="card border-0 shadow-sm p-3">
                        <p className="text-muted mb-1">
                            Online Devices
                        </p>

                        <h3 className="fw-bold text-success">
                            {onlineDevices}
                        </h3>

                        <i className="bi bi-check-circle fs-3 text-success"></i>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="card border-0 shadow-sm p-3">
                        <p className="text-muted mb-1">
                            Total Rooms
                        </p>

                        <h3 className="fw-bold">
                            {totalRooms}
                        </h3>

                        <i className="bi bi-house fs-3 text-info"></i>
                    </div>
                </div>

            </div>

            {/* Device Status Overview */}
            <div className="card border-0 shadow-sm p-4 mb-4">

                <h5 className="fw-bold mb-3">
                    Device Status Overview
                </h5>

                <div className="d-flex justify-content-between mb-2">
                    <span>Online</span>

                    <strong className="text-success">
                        {onlineDevices}
                    </strong>
                </div>

                <div
                    className="progress mb-3"
                    style={{ height: '12px' }}
                >
                    <div
                        className="progress-bar bg-success"
                        style={{ width: `${onlinePercentage}%` }}
                    ></div>
                </div>

                <div className="d-flex justify-content-between">
                    <span>Offline</span>

                    <strong className="text-danger">
                        {offlineDevices}
                    </strong>
                </div>

            </div>

            {/* Sensor Information */}
            <div className="card border-0 shadow-sm p-4 mb-4">

                <h5 className="fw-bold mb-3">
                    <i className="bi bi-thermometer-half me-2"></i>
                    Latest Sensor Information
                </h5>

                {/* Historical Sensor Charts */}
                <div className="mb-4">
                    <SensorCharts
                        sensorHistory={sensorHistory}
                    />
                </div>

                {sensor ? (
                    <div className="row g-3">

                        <div className="col-md-3">
                            <div className="bg-light rounded p-3">
                                <p className="text-muted mb-1">
                                    Temperature
                                </p>

                                <h4 className="fw-bold">
                                    {sensor.temperature} °C
                                </h4>
                            </div>
                        </div>

                        <div className="col-md-3">
                            <div className="bg-light rounded p-3">
                                <p className="text-muted mb-1">
                                    Humidity
                                </p>

                                <h4 className="fw-bold">
                                    {sensor.humidity} %
                                </h4>
                            </div>
                        </div>

                        <div className="col-md-3">
                            <div className="bg-light rounded p-3">
                                <p className="text-muted mb-1">
                                    Motion
                                </p>

                                <h4 className="fw-bold">
                                    {sensor.motion
                                        ? 'Detected'
                                        : 'Not Detected'}
                                </h4>
                            </div>
                        </div>

                        <div className="col-md-3">
                            <div className="bg-light rounded p-3">
                                <p className="text-muted mb-1">
                                    Solar Voltage
                                </p>

                                <h4 className="fw-bold">
                                    {sensor.solar_voltage} V
                                </h4>
                            </div>
                        </div>

                    </div>
                ) : (
                    <p className="text-muted mb-0">
                        No sensor readings available yet.
                        Send sensor data to the backend to display analytics.
                    </p>
                )}

            </div>

            {/* Smart Home Insights */}
            <div className="card border-0 shadow-sm p-4">

                <h5 className="fw-bold mb-3">
                    <i className="bi bi-lightbulb me-2 text-warning"></i>
                    Smart Home Insights
                </h5>

                <p className="mb-1">
                    Your smart home currently has {totalDevices} devices
                    across {totalRooms} rooms.
                </p>

                <p className="mb-0 text-muted">
                    {onlineDevices} devices are online and {offlineDevices}
                    {' '}devices are offline.
                </p>

            </div>

        </div>
    );
}

export default Analytics;
