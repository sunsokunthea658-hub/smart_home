
import { NavLink } from 'react-router-dom';
import '../styles/sidebar.css';

function Sidebar({ isOpen, onClose }) {
    const menuItems = [
        {
            title: 'Dashboard',
            path: '/dashboard',
            icon: 'bi-grid-1x2-fill'
        },
        {
            title: 'Devices',
            path: '/devices',
            icon: 'bi-cpu-fill'
        },
        {
            title: 'ESP32',
            path: '/boards',
            icon: 'bi-motherboard-fill'
        },
        {
            title: 'Rooms',
            path: '/rooms',
            icon: 'bi-door-open-fill'
        },
        {
            title: 'Analytics',
            path: '/analytics',
            icon: 'bi-bar-chart-fill'
        },
        {
            title: 'Notifications',
            path: '/notifications',
            icon: 'bi-bell-fill'
        }
    ];

    const settingItems = [
        {
            title: 'Settings',
            path: '/settings',
            icon: 'bi-gear-fill'
        },
        {
            title: 'Help & Support',
            path: '/help',
            icon: 'bi-question-circle-fill'
        }
    ];

    return (
        <>
            {/* Mobile Overlay */}
            <div
                className={`sidebar-overlay ${isOpen ? 'show' : ''}`}
                onClick={onClose}
            ></div>

            {/* Sidebar */}
            <aside className={`sidebar ${isOpen ? 'sidebar-open' : ''}`}>

                {/* Logo */}
                <div className="sidebar-header">
                    <div className="sidebar-brand">
                        <div className="brand-icon">
                            <i className="bi bi-house-gear-fill"></i>
                        </div>

                        <span>SmartHome</span>
                    </div>

                    <button
                        className="sidebar-close"
                        onClick={onClose}
                        aria-label="Close sidebar"
                    >
                        <i className="bi bi-x-lg"></i>
                    </button>
                </div>

                {/* Navigation */}
                <nav className="sidebar-navigation">

                    <p className="sidebar-heading">MAIN MENU</p>

                    {menuItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === '/dashboard'}
                            onClick={onClose}
                            className={({ isActive }) =>
                                `sidebar-link ${isActive ? 'active' : ''}`
                            }
                        >
                            <i className={`bi ${item.icon}`}></i>
                            <span>{item.title}</span>
                        </NavLink>
                    ))}

                    <p className="sidebar-heading settings-heading">
                        PREFERENCES
                    </p>

                    {settingItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            onClick={onClose}
                            className={({ isActive }) =>
                                `sidebar-link ${isActive ? 'active' : ''}`
                            }
                        >
                            <i className={`bi ${item.icon}`}></i>
                            <span>{item.title}</span>
                        </NavLink>
                    ))}

                </nav>

                {/* Bottom Card */}
                <div className="sidebar-bottom">
                    <div className="sidebar-help-icon">
                        <i className="bi bi-lightbulb-fill"></i>
                    </div>

                    <h6>Smart Living Tips</h6>

                    <p>
                        Monitor your devices regularly to save energy.
                    </p>

                    <a href="#help" onClick={onClose}>
                        Learn More
                        <i className="bi bi-arrow-right"></i>
                    </a>
                </div>

                {/* Footer */}
                <div className="sidebar-footer">
                    <span className="sidebar-online-dot"></span>
                    System Connected
                </div>

            </aside>
        </>
    );
}

export default Sidebar;
