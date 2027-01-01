import { useEffect, useState } from "react";
import { getRooms } from "../../services/roomService";

function RoomList() {
    const [rooms, setRooms] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchRooms = async () => {
            try {
                const data = await getRooms();
                setRooms(data);
            } catch (err) {
                console.error(err);
                setError("Failed to load rooms.");
            } finally {
                setLoading(false);
            }
        };

        fetchRooms();
    }, []);

    if (loading) return <p>Loading rooms...</p>;

    if (error) {
        return <div className="alert alert-danger">{error}</div>;
    }

    return (
        <div className="container-fluid">
            <h4 className="mb-4">My Rooms</h4>

            <div className="row g-3">
                {rooms.length === 0 ? (
                    <p>No rooms found.</p>
                ) : (
                    rooms.map((room) => (
                        <div className="col-md-4" key={room.id}>
                            <div className="card shadow-sm border-0 h-100">
                                <div className="card-body">
                                    <h5>{room.icon || "🏠"} {room.name}</h5>

                                    <p className="text-muted">
                                        {room.description || "No description"}
                                    </p>

                                    <span className={`badge ${
                                        room.is_active
                                            ? "bg-success"
                                            : "bg-secondary"
                                    }`}>
                                        {room.is_active ? "Active" : "Inactive"}
                                    </span>
                                </div>
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

export default RoomList;