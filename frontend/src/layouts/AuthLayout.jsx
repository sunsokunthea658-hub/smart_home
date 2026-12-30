
import '../styles/auth.css';

function AuthLayout({ title, subtitle, children }) {
    return (
        <div className="auth-page">

            {/* Left Section */}
            <section className="auth-visual">
                <div className="auth-visual-overlay"></div>

                <div className="auth-brand">
                    <i className="bi bi-house-gear-fill"></i>
                    SmartHome
                </div>

                <div className="auth-visual-content">
                    <span className="auth-tag">
                        <i className="bi bi-stars"></i>
                        SMART LIVING EXPERIENCE
                    </span>

                    <h1>
                        Your Home.
                        <br />
                        <span>Your Control.</span>
                    </h1>

                    <p>
                        Experience a smarter lifestyle with connected
                        devices, intelligent monitoring, and convenient
                        home management.
                    </p>

                    <div className="auth-benefit">
                        <i className="bi bi-check-circle-fill"></i>
                        Smart device management
                    </div>

                    <div className="auth-benefit">
                        <i className="bi bi-check-circle-fill"></i>
                        Real-time home monitoring
                    </div>

                    <div className="auth-benefit">
                        <i className="bi bi-check-circle-fill"></i>
                        Simple and secure access
                    </div>
                </div>

                <div className="auth-visual-footer">
                    © 2026 SmartHome IoT
                </div>
            </section>

            {/* Right Section */}
            <section className="auth-form-section">
                <div className="auth-form-wrapper">

                    <div className="auth-mobile-brand">
                        <i className="bi bi-house-gear-fill"></i>
                        SmartHome
                    </div>

                    <div className="auth-heading">
                        <h2>{title}</h2>
                        <p>{subtitle}</p>
                    </div>

                    {children}

                </div>
            </section>

        </div>
    );
}

export default AuthLayout;
