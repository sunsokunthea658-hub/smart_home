
import {
    BrowserRouter,
    Routes,
    Route,
    Navigate
} from 'react-router-dom';

// Public Pages
import Welcome from './pages/Welcome';
import Login from './pages/Login';
import Register from './pages/Register';

// Dashboard Pages
import Dashboard from './pages/Dashboard';
import Devices from './pages/Devices';
import Boards from './pages/Boards';
import Rooms from './pages/Rooms';
import RoomDetails from './pages/RoomDetails';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import HelpSupport from './pages/HelpSupport';
import Notifications from './pages/Notifications';

// Layout
import PanelLayout from './layouts/PanelLayout';

// Protect dashboard pages
import ProtectedRoute from './components/ProtectedRoute';

function App() {
    return (
        <BrowserRouter>
            <Routes>

                {/* Public Pages */}
                <Route path="/" element={<Welcome />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                {/* Protected Dashboard Layout */}
                <Route
                    element={
                        <ProtectedRoute>
                            <PanelLayout />
                        </ProtectedRoute>
                    }
                >

                    {/* Dashboard */}
                    <Route
                        path="/dashboard"
                        element={<Dashboard />}
                    />

                    {/* Devices */}
                    <Route
                        path="/devices"
                        element={<Devices />}
                    />

                    {/* ESP32 boards */}
                    <Route
                        path="/boards"
                        element={<Boards />}
                    />

                    {/* Rooms */}
                    <Route
                        path="/rooms"
                        element={<Rooms />}
                    />

                    {/* Room Details */}
                    <Route
                        path="/rooms/:id"
                        element={<RoomDetails />}
                    />

                    {/* Analytics */}
                    <Route
                        path="/analytics"
                        element={<Analytics />}
                    />

                    {/* Notifications */}
                    <Route
                        path="/notifications"
                        element={<Notifications />}
                    />

                    {/* Settings */}
                    <Route
                        path="/settings"
                        element={<Settings />}
                    />

                    {/* Help & Support */}
                    <Route
                        path="/help"
                        element={<HelpSupport />}
                    />

                </Route>

                {/* Unknown URL */}
                <Route
                    path="*"
                    element={<Navigate to="/" replace />}
                />

            </Routes>
        </BrowserRouter>
    );
}

export default App;
