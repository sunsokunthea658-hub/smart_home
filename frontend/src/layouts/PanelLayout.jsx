
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Sidebar from '../components/Sidebar';
import '../styles/inner-pages.css';

function PanelLayout({ title, subtitle, children }) {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const navigate = useNavigate();

    const handleLogout = () => {
        sessionStorage.removeItem('user');
        navigate('/');
    };

    return (
        <div className="dashboard-layout">

            <Sidebar
                isOpen={isSidebarOpen}
                onClose={() => setIsSidebarOpen(false)}
            />

            <main className="dashboard-main">

                <header className="dashboard-navbar">

                    <div className="dashboard-navbar-left">
                        <button
                            className="mobile-menu-btn"
                            onClick={() => setIsSidebarOpen(true)}
                        >
                            <i className="bi bi-list"></i>
                        </button>

                        <div>
                            <h4>{title}</h4>
                            <p>{subtitle}</p>
                        </div>
                    </div>

                    <div className="dashboard-actions">

                        <button className="notification-btn">
                            <i className="bi bi-bell"></i>
                        </button>

                        <div className="user-profile">
                            <div className="user-avatar">A</div>
                            <div>
                                <strong>Admin</strong>
                                <small>Administrator</small>
                            </div>
                        </div>

                        <button
                            className="btn btn-outline-danger btn-sm"
                            onClick={handleLogout}
                        >
                            <i className="bi bi-box-arrow-right"></i>
                            <span> Logout</span>
                        </button>

                    </div>
                </header>

                <div className="inner-page-content">
                    {children}
                </div>

            </main>
        </div>
    );
}

export default PanelLayout;
