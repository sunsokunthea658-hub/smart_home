
import { useState } from 'react';
import { useNavigate, Outlet, useLocation } from 'react-router-dom';

import Sidebar from '../components/Sidebar';
import { clearUser } from '../services/session';
import '../styles/inner-pages.css';

function PanelLayout({ title, subtitle, children }) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const navigate = useNavigate();
    const location = useLocation();

    // Page titles
    const pageInfo = {
        '/dashboard': {
            title: 'Dashboard',
            subtitle: 'Welcome to your Smart Home Dashboard'
        },
        '/devices': {
            title: 'Devices',
            subtitle: 'Manage and control your smart devices'
        },
        '/boards': {
            title: 'ESP32',
            subtitle: 'Connect your ESP32 and choose its pins'
        },
        '/rooms': {
            title: 'Rooms',
            subtitle: 'Manage your smart home rooms'
        },
        '/analytics': {
            title: 'Analytics',
            subtitle: 'Monitor your smart home performance'
        },
        '/notifications': {
            title: 'Notifications',
            subtitle: 'Manage your smart home alerts'
        },
        '/settings': {
            title: 'Settings',
            subtitle: 'Manage your account and preferences'
        },
        '/help': {
            title: 'Help & Support',
            subtitle: 'Get assistance with your smart home system'
        }
    };

    const currentPage = pageInfo[location.pathname] || {
        title: title || 'SmartHome',
        subtitle: subtitle || 'Smart Home Management System'
    };

    // Logout
    const handleLogout = () => {
        clearUser();
        navigate('/');
    };

    return (
        <div className="dashboard-layout">

            {/* Sidebar */}
            <Sidebar
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
            />

            {/* Main Content */}
            <main className="dashboard-main">

                {/* Navbar */}
                <header className="dashboard-navbar">

                    <div className="dashboard-navbar-left">

                        {/* Mobile Menu Button */}
                        <button
                            className="mobile-menu-btn"
                            onClick={() => setIsSidebarOpen(true)}
                            aria-label="Open sidebar"
                        >
                            <i className="bi bi-list"></i>
                        </button>

                        <div>
                            <h4>{title || currentPage.title}</h4>
                            <p>{subtitle || currentPage.subtitle}</p>
                        </div>

                    </div>

                    {/* Navbar Actions */}
                    <div className="dashboard-actions">

                        {/* Notification Button */}
                        <button
                            className="notification-btn"
                            onClick={() => navigate('/notifications')}
                            title="Notifications"
                        >
                            <i className="bi bi-bell"></i>
                        </button>

                        {/* User Profile */}
                        <div className="user-profile">
                            <div className="user-avatar">A</div>

                            <div>
                                <strong>Admin</strong>
                                <small>Administrator</small>
                            </div>
                        </div>

                        {/* Logout */}
                        <button
                            className="btn btn-outline-danger btn-sm"
                            onClick={handleLogout}
                        >
                            <i className="bi bi-box-arrow-right"></i>
                            <span> Logout</span>
                        </button>

                    </div>

                </header>

                {/* Page Content */}
                <div className="inner-page-content">
                    {children || <Outlet />}
                </div>

            </main>

        </div>
    );
}

export default PanelLayout;
