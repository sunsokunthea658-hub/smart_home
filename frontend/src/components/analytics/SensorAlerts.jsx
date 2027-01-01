function SensorAlerts({ sensor }) {
    if (!sensor) {
        return (
            <div className="alert alert-secondary border-0">
                <i className="bi bi-info-circle me-2"></i>
                No sensor data available.
            </div>
        );
    }

    const alerts = [];

    // Temperature alert
    if (sensor.temperature > 35) {
        alerts.push({
            title: "High Temperature",
            message: `Temperature is ${sensor.temperature} °C. It is above 35 °C.`,
            icon: "bi-thermometer-high",
            color: "danger"
        });
    }

    // Humidity alert
    if (sensor.humidity > 80) {
        alerts.push({
            title: "High Humidity",
            message: `Humidity is ${sensor.humidity}%. It is above 80%.`,
            icon: "bi-droplet-half",
            color: "warning"
        });
    }

    // Solar voltage alert
    if (sensor.solar_voltage != null && sensor.solar_voltage < 3) {
        alerts.push({
            title: "Low Solar Voltage",
            message: `Solar voltage is ${sensor.solar_voltage} V. It is below 3 V.`,
            icon: "bi-sun",
            color: "warning"
        });
    }

    return (
        <div className="card border-0 shadow-sm p-4 mb-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0">
                    <i className="bi bi-bell me-2 text-warning"></i>
                    Sensor Alerts
                </h5>

                <span className={`badge ${alerts.length > 0 ? "bg-danger" : "bg-success"}`}>
                    {alerts.length} Alerts
                </span>
            </div>

            {alerts.length === 0 ? (
                <div className="alert alert-success mb-0">
                    <i className="bi bi-check-circle me-2"></i>
                    All sensor conditions are normal.
                </div>
            ) : (
                <div className="d-flex flex-column gap-2">
                    {alerts.map((alert, index) => (
                        <div
                            key={index}
                            className={`alert alert-${alert.color} d-flex align-items-start mb-0`}
                        >
                            <i className={`bi ${alert.icon} fs-4 me-3`}></i>
                            <div>
                                <strong>{alert.title}</strong>
                                <p className="mb-0">{alert.message}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default SensorAlerts;