import { useEffect, useState } from "react";
import {
    getDevices,
    controlDevice
} from "../../services/deviceService";

function DeviceList() {
    const [devices, setDevices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [controllingId, setControllingId] = useState(null);

    const fetchDevices = async () => {
        try {
            const data = await getDevices();
            setDevices(data);
            setError("");
        } catch (err) {
            console.error(err);
            setError("Failed to load devices.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDevices();
    }, []);

    const handleControl = async (device) => {
        try {
            setControllingId(device.id);
            setError("");

            const updatedDevice = await controlDevice(
                device.id,
                !device.status
            );

            setDevices((previousDevices) =>
                previousDevices.map((item) =>
                    item.id === device.id
                        ? { ...item, ...updatedDevice }
                        : item
                )
            );
        } catch (err) {
            console.error(err);
            setError("Failed to control device. Please try again.");
        } finally {
            setControllingId(null);
        }
    };

    if (loading) return <p>Loading devices...</p>;

    return (
        <div className="container-fluid">
            {error && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            <div className="row g-3">
                {devices.length === 0 ? (
                    <p>No devices found.</p>
                ) : (
                    devices.map((device) => (
                        <div className="col-md-4" key={device.id}>
                            <div className="card shadow-sm border-0">
                                <div className="card-body">
                                    <h5>{device.name}</h5>

                                    <p className="text-muted">
                                        Type: {device.device_type}
                                    </p>

                                    <p>
                                        Room ID: {device.room_id ?? "Unassigned"}
                                    </p>

                                    <span
                                        className={`badge ${
                                            device.status
                                                ? "bg-success"
                                                : "bg-secondary"
                                        }`}
                                    >
                                        {device.status ? "ON" : "OFF"}
                                    </span>

                                    <span className="badge bg-info text-dark ms-2">
                                        {device.control_mode}
                                    </span>

                                    <div className="mt-3">
                                        <button
                                            className={`btn ${
                                                device.status
                                                    ? "btn-danger"
                                                    : "btn-success"
                                            }`}
                                            onClick={() => handleControl(device)}
                                            disabled={
                                                controllingId === device.id ||
                                                device.control_mode === "auto"
                                            }
                                        >
                                            {controllingId === device.id
                                                ? "Updating..."
                                                : device.status
                                                ? "Turn OFF"
                                                : "Turn ON"}
                                        </button>
                                    </div>

                                    {device.control_mode === "auto" && (
                                        <small className="text-muted d-block mt-2">
                                            Automatic mode is enabled.
                                        </small>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

export default DeviceList;