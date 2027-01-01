import api from "./api";

// Get all notifications
export const getNotifications = () =>
    api.get("/api/notifications/").then(res => res.data);

// Create notification
export const createNotification = (data) =>
    api.post("/api/notifications/", data).then(res => res.data);

// Mark notification as read
export const markNotificationAsRead = (id) =>
    api.patch(`/api/notifications/${id}/read`).then(res => res.data);

// Delete notification
export const deleteNotification = (id) =>
    api.delete(`/api/notifications/${id}`).then(res => res.data);