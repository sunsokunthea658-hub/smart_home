
import { useEffect, useState } from "react";

import {
    getNotifications,
    markNotificationAsRead,
    deleteNotification
} from "../services/notificationService";

function Notifications() {
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [processingId, setProcessingId] = useState(null);
    const [clearing, setClearing] = useState(false);

    // Fetch notifications
    const fetchNotifications = async () => {
        try {
            const data = await getNotifications();
            setNotifications(data);
            setError("");
        } catch (err) {
            console.error("Failed to load notifications:", err);
            setError("Failed to load notifications. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    // Initial loading and automatic refresh every 5 seconds
    useEffect(() => {
        fetchNotifications();

        const interval = setInterval(() => {
            fetchNotifications();
        }, 5000);

        return () => clearInterval(interval);
    }, []);

    // Mark notification as read
    const handleMarkAsRead = async (id) => {
        try {
            setProcessingId(id);

            await markNotificationAsRead(id);
            await fetchNotifications();

        } catch (err) {
            console.error("Failed to mark notification as read:", err);
            setError("Failed to update notification.");
        } finally {
            setProcessingId(null);
        }
    };

    // Delete notification
    const handleDelete = async (id) => {
        if (!window.confirm("Delete this notification?")) return;

        try {
            setProcessingId(id);

            await deleteNotification(id);
            await fetchNotifications();

        } catch (err) {
            console.error("Failed to delete notification:", err);
            setError("Failed to delete notification.");
        } finally {
            setProcessingId(null);
        }
    };

    // Clear all notifications
    const handleClearAll = async () => {
        if (notifications.length === 0) return;

        const confirmed = window.confirm(
            "Are you sure you want to delete all notifications?"
        );

        if (!confirmed) return;

        try {
            setClearing(true);

            await Promise.all(
                notifications.map(item => deleteNotification(item.id))
            );

            await fetchNotifications();

        } catch (err) {
            console.error("Failed to clear notifications:", err);
            setError(
                "Some notifications could not be deleted. Please refresh and try again."
            );
            await fetchNotifications();
        } finally {
            setClearing(false);
        }
    };

    // Calculate unread notifications
    const unreadCount = notifications.filter(
        item => !item.is_read
    ).length;

    const readCount = notifications.length - unreadCount;

    if (loading) {
        return (
            <div className="container-fluid py-5 text-center">
                <div className="spinner-border text-primary"></div>
                <p className="mt-3">Loading notifications...</p>
            </div>
        );
    }

    return (
        <div className="container-fluid">

            {/* Page Header */}
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-4">

                <div>
                    <h2 className="fw-bold">Notifications</h2>
                    <p className="text-muted mb-0">
                        Manage your smart home alerts and updates.
                    </p>
                </div>

                {notifications.length > 0 && (
                    <button
                        className="btn btn-outline-danger"
                        onClick={handleClearAll}
                        disabled={clearing}
                    >
                        <i className="bi bi-trash me-2"></i>
                        {clearing ? "Clearing..." : "Clear All"}
                    </button>
                )}

            </div>

            {/* Error Message */}
            {error && (
                <div className="alert alert-danger d-flex justify-content-between align-items-center">
                    <span>{error}</span>

                    <button
                        className="btn btn-sm btn-outline-danger"
                        onClick={fetchNotifications}
                    >
                        Retry
                    </button>
                </div>
            )}

            {/* Notification Statistics */}
            <div className="row g-3 mb-4">

                <div className="col-md-4">
                    <div className="content-panel">
                        <small className="text-muted">Total Notifications</small>
                        <h3 className="fw-bold mt-2">
                            {notifications.length}
                        </h3>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="content-panel">
                        <small className="text-muted">Unread</small>
                        <h3 className="fw-bold text-danger mt-2">
                            {unreadCount}
                        </h3>
                    </div>
                </div>

                <div className="col-md-4">
                    <div className="content-panel">
                        <small className="text-muted">Read</small>
                        <h3 className="fw-bold text-success mt-2">
                            {readCount}
                        </h3>
                    </div>
                </div>

            </div>

            {/* Notification List */}
            {notifications.length === 0 ? (

                <div className="content-panel text-center py-5">

                    <i className="bi bi-bell-slash fs-1 text-muted"></i>

                    <h5 className="mt-3">No notifications</h5>

                    <p className="text-muted mb-0">
                        You're all caught up!
                    </p>

                </div>

            ) : (

                <div className="d-flex flex-column gap-3">

                    {notifications.map(item => (

                        <div
                            key={item.id}
                            className={`card border-0 shadow-sm ${
                                item.is_read
                                    ? ""
                                    : "border-start border-4 border-primary"
                            }`}
                        >

                            <div className="card-body d-flex justify-content-between align-items-start flex-wrap gap-3">

                                {/* Notification Information */}
                                <div className="d-flex gap-3">

                                    <i
                                        className={`bi ${
                                            item.severity === "danger"
                                                ? "bi-exclamation-triangle text-danger"
                                                : "bi-info-circle text-warning"
                                        } fs-3`}
                                    ></i>

                                    <div>

                                        <h6 className="fw-bold mb-1">

                                            {item.title}

                                            {!item.is_read && (
                                                <span className="badge bg-primary ms-2">
                                                    New
                                                </span>
                                            )}

                                        </h6>

                                        <p className="text-muted mb-1">
                                            {item.message}
                                        </p>

                                        <small className="text-muted">
                                            {new Date(
                                                item.created_at
                                            ).toLocaleString()}
                                        </small>

                                    </div>

                                </div>

                                {/* Notification Actions */}
                                <div className="d-flex gap-2">

                                    {!item.is_read && (

                                        <button
                                            className="btn btn-sm btn-outline-primary"
                                            disabled={processingId === item.id}
                                            onClick={() =>
                                                handleMarkAsRead(item.id)
                                            }
                                        >
                                            {processingId === item.id
                                                ? "Updating..."
                                                : "Mark as read"}
                                        </button>

                                    )}

                                    <button
                                        className="btn btn-sm btn-outline-danger"
                                        disabled={processingId === item.id}
                                        onClick={() =>
                                            handleDelete(item.id)
                                        }
                                        title="Delete notification"
                                    >
                                        <i className="bi bi-trash"></i>
                                    </button>

                                </div>

                            </div>

                        </div>

                    ))}

                </div>

            )}

            {/* Auto Refresh Information */}
            <div className="text-muted small mt-4">
                <i className="bi bi-arrow-repeat me-2"></i>
                Notifications automatically refresh every 5 seconds.
            </div>

        </div>
    );
}

export default Notifications;
