// A value is null when the sensor could not be read
const withUnit = (value, unit) => (value == null ? '--' : `${value} ${unit}`);

function LiveMonitoring({ sensor, devices }) {

    const onlineDevices = devices.filter(
        device => device.status === true
    ).length;

    const offlineDevices = devices.length - onlineDevices;

    const monitoringCards = [
        {
            title: 'Temperature',
            value: withUnit(sensor?.temperature, '°C'),
            icon: 'bi-thermometer-half',
            color: 'warning',
            description: 'Current temperature'
        },
        {
            title: 'Humidity',
            value: withUnit(sensor?.humidity, '%'),
            icon: 'bi-droplet-half',
            color: 'primary',
            description: 'Current humidity'
        },
        {
            title: 'Motion Detection',
            value: sensor
                ? (sensor.motion ? 'Detected' : 'Not Detected')
                : '--',
            icon: 'bi-person-walking',
            color: sensor?.motion ? 'success' : 'secondary',
            description: 'Motion sensor status'
        },
        {
            title: 'Solar Voltage',
            value: withUnit(sensor?.solar_voltage, 'V'),
            icon: 'bi-sun',
            color: 'warning',
            description: 'Current solar voltage'
        }
    ];

    return (
        <div className="mb-4">

            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
                <div>
                    <h5 className="fw-bold mb-1">
                        <i className="bi bi-activity text-success me-2"></i>
                        Live Monitoring
                    </h5>
                    <p className="text-muted mb-0">
                        Current smart home conditions
                    </p>
                </div>

                <span className="badge bg-success-subtle text-success px-3 py-2">
                    <i className="bi bi-circle-fill me-2"></i>
                    Auto Refresh
                </span>
            </div>

            {/* Sensor Cards */}
            <div className="row g-3 mb-4">
                {monitoringCards.map((item, index) => (
                    <div className="col-12 col-sm-6 col-xl-3" key={index}>
                        <div className="card border-0 shadow-sm h-100 p-3">
                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <span className="text-muted fw-medium">
                                    {item.title}
                                </span>

                                <div className={`rounded-circle bg-${item.color}-subtle p-3`}>
                                    <i className={`bi ${item.icon} fs-5 text-${item.color}`}></i>
                                </div>
                            </div>

                            <h3 className="fw-bold mb-1">
                                {item.value}
                            </h3>

                            <small className="text-muted">
                                {item.description}
                            </small>
                        </div>
                    </div>
                ))}
            </div>

            {/* Device Status */}
            <div className="card border-0 shadow-sm p-4">
                <h6 className="fw-bold mb-3">
                    <i className="bi bi-cpu me-2 text-primary"></i>
                    Device Status
                </h6>

                <div className="row g-3">
                    <div className="col-6">
                        <div className="bg-success-subtle rounded p-3">
                            <small className="text-success">Online Devices</small>
                            <h3 className="fw-bold text-success mb-0">
                                {onlineDevices}
                            </h3>
                        </div>
                    </div>

                    <div className="col-6">
                        <div className="bg-danger-subtle rounded p-3">
                            <small className="text-danger">Offline Devices</small>
                            <h3 className="fw-bold text-danger mb-0">
                                {offlineDevices}
                            </h3>
                        </div>
                    </div>
                </div>
            </div>

            {/* Last Update */}
            <div className="text-end mt-2">
                <small className="text-muted">
                    Last sensor reading: {' '}
                    {sensor?.created_at
                        ? new Date(sensor.created_at).toLocaleString()
                        : 'No data available'}
                </small>
            </div>

        </div>
    );
}

export default LiveMonitoring;
