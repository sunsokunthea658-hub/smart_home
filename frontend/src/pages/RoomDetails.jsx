
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

import { getRooms, getDevices } from "../services/api";
import { controlDevice } from "../services/deviceService";

function RoomDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [room, setRoom] = useState(null);
    const [devices, setDevices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [controllingId, setControllingId] = useState(null);

    // Load room and device information
    useEffect(() => {
        const loadRoomDetails = async () => {
            try {
                setLoading(true);
                setError("");

                const [roomsData, devicesData] = await Promise.all([
                    getRooms(),
                    getDevices()
                ]);

                const selectedRoom = roomsData.find(
                    item => Number(item.id) === Number(id)
                );

                if (!selectedRoom) {
                    setError("Room not found.");
                    return;
                }

                setRoom(selectedRoom);

                const roomDevices = devicesData.filter(
                    device => Number(device.room_id) === Number(id)
                );

                setDevices(roomDevices);

            } catch (err) {
                console.error(err);
                setError("Failed to load room details.");
            } finally {
                setLoading(false);
            }
        };

        loadRoomDetails();
    }, [id]);

    // Control device ON/OFF
    const handleControl = async (device) => {
        try {
            setControllingId(device.id);
            setError("");

            const updatedDevice = await controlDevice(
                device.id,
                !device.status
            );

            setDevices(current =>
                current.map(item =>
                    item.id === device.id
                        ? { ...item, ...updatedDevice }
                        : item
                )
            );

        } catch (err) {
            console.error(err);
            setError("Failed to control device.");
        } finally {
            setControllingId(null);
        }
    };

    // Loading state
    if (loading) {
        return (
            <div className="container-fluid py-5 text-center">
                <div className="spinner-border text-primary"></div>
                <p className="mt-3">Loading room details...</p>
            </div>
        );
    }

    // Error state
    if (error && !room) {
        return (
            <div className="container-fluid">
                <div className="alert alert-danger">
                    {error}
                </div>

                <button
                    className="btn btn-secondary"
                    onClick={() => navigate("/rooms")}
                >
                    <i className="bi bi-arrow-left"></i>
                    {" "}Back to Rooms
                </button>
            </div>
        );
    }

    const activeDevices = devices.filter(
        device => device.status === true
    ).length;

    const offlineDevices = devices.length - activeDevices;

    return (
        <div className="container-fluid">

            {/* Back Button */}
            <button
                className="btn btn-outline-secondary mb-4"
                onClick={() => navigate("/rooms")}
            >
                <i className="bi bi-arrow-left"></i>
                {" "}Back to Rooms
            </button>

            {/* Error Message */}
            {error && (
                <div className="alert alert-danger">
                    {error}
                </div>
            )}

            {/* Room Information */}
            <div className="content-panel mb-4">
                <div className="d-flex align-items-center gap-3">

                    <div className="room-icon blue">
                        <i className={`bi ${room?.icon || "bi-house"}`}></i>
                    </div>

                    <div>
                        <h3>{room?.name}</h3>

                        <p className="text-muted mb-0">
                            {room?.description || "No description"}
                        </p>
                    </div>

                </div>
            </div>

            {/* Device Statistics */}
            <div className="summary-grid mb-4">

                <div className="summary-card">
                    <div>
                        <small>Total Devices</small>
                        <h3>{devices.length}</h3>
                    </div>

                    <div className="summary-icon blue">
                        <i className="bi bi-cpu"></i>
                    </div>
                </div>

                <div className="summary-card">
                    <div>
                        <small>Active Devices</small>
                        <h3>{activeDevices}</h3>
                    </div>

                    <div className="summary-icon green">
                        <i className="bi bi-power"></i>
                    </div>
                </div>

                <div className="summary-card">
                    <div>
                        <small>Inactive Devices</small>
                        <h3>{offlineDevices}</h3>
                    </div>

                    <div className="summary-icon orange">
                        <i className="bi bi-power"></i>
                    </div>
                </div>

            </div>

            {/* Room Devices */}
            <div className="content-panel">

                <div className="panel-toolbar">
                    <div>
                        <h5>Room Devices</h5>
                        <p>Manage devices assigned to this room.</p>
                    </div>

                    <i className="bi bi-cpu support-form-icon"></i>
                </div>

                <div className="row g-3">

                    {devices.length === 0 ? (
                        <div className="col-12 text-center py-4">
                            <i className="bi bi-inbox fs-1 text-muted"></i>

                            <p className="text-muted mt-2">
                                No devices assigned to this room.
                            </p>
                        </div>
                    ) : (
                        devices.map(device => (
                            <div className="col-md-4" key={device.id}>

                                <div className="card border-0 shadow-sm h-100">
                                    <div className="card-body">

                                        <div className="d-flex justify-content-between align-items-center mb-3">
                                            <h5 className="mb-0">
                                                {device.name}
                                            </h5>

                                            <i className="bi bi-cpu fs-4 text-primary"></i>
                                        </div>

                                        <p className="text-muted">
                                            {device.device_type}
                                        </p>

                                        <div className="mb-3">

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

                                        </div>

                                        <button
                                            className={`btn mt-2 w-100 ${
                                                device.status
                                                    ? "btn-danger"
                                                    : "btn-success"
                                            }`}
                                            disabled={
                                                controllingId === device.id ||
                                                device.control_mode === "auto"
                                            }
                                            onClick={() => handleControl(device)}
                                        >
                                            {controllingId === device.id
                                                ? "Updating..."
                                                : device.control_mode === "auto"
                                                    ? "Automatic Control"
                                                    : device.status
                                                        ? "Turn OFF"
                                                        : "Turn ON"}
                                        </button>

                                    </div>
                                </div>

                            </div>
                        ))
                    )}

                </div>
            </div>

        </div>
    );
}

export default RoomDetails;
