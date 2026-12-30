
import { Link } from 'react-router-dom';
import '../styles/welcome.css';

function Welcome() {
    return (
        <div className="welcome-page">

            {/* Navbar */}
            <nav className="welcome-navbar">
                <Link to="/" className="welcome-logo">
                    <i className="bi bi-house-gear-fill"></i>
                    SmartHome
                </Link>

                <div className="welcome-nav-links">
                    <a href="#home">Home</a>
                    <a href="#features">Features</a>
                    <a href="#about">About</a>
                </div>

                <div className="welcome-auth">
                    <Link to="/login" className="login-link">
                        Login
                    </Link>

                    <Link to="/register" className="register-btn">
                        Get Started
                    </Link>
                </div>
            </nav>

            {/* Animated Hero */}
            <section className="welcome-hero" id="home">

                <div className="animated-background">
                    <div className="glow glow-one"></div>
                    <div className="glow glow-two"></div>
                    <div className="glow glow-three"></div>
                    <div className="hero-grid"></div>
                </div>

                <div className="hero-content">
                    <span className="hero-badge">
                        <i className="bi bi-stars"></i>
                        SMART LIVING STARTS HERE
                    </span>

                    <h1>
                        Control Your Home,
                        <br />
                        <span>Anywhere, Anytime.</span>
                    </h1>

                    <p>
                        Experience a smarter and more comfortable lifestyle.
                        Monitor your devices, control your home, and manage
                        energy usage from one simple platform.
                    </p>

                    <div className="hero-buttons">
                        <Link to="/register" className="hero-primary-btn">
                            Get Started
                            <i className="bi bi-arrow-right"></i>
                        </Link>

                        <a href="#features" className="hero-secondary-btn">
                            Explore Features
                        </a>
                    </div>

                    <div className="hero-benefits">
                        <span><i className="bi bi-check-circle-fill"></i> Easy Control</span>
                        <span><i className="bi bi-check-circle-fill"></i> Real-time Monitoring</span>
                        <span><i className="bi bi-check-circle-fill"></i> Smart Living</span>
                    </div>
                </div>

                <div className="hero-visual">
                    <div className="smart-home-card">
                        <div className="smart-card-top">
                            <span>Smart Home</span>
                            <i className="bi bi-wifi"></i>
                        </div>

                        <div className="smart-home-icon">
                            <i className="bi bi-house-heart-fill"></i>
                        </div>

                        <h4>Your Home</h4>
                        <p>Everything is connected.</p>

                        <div className="smart-home-status">
                            <span></span> All Systems Active
                        </div>

                        <div className="smart-device-preview">
                            <div>
                                <i className="bi bi-lightbulb-fill"></i>
                                <small>Lights</small>
                                <strong>ON</strong>
                            </div>

                            <div>
                                <i className="bi bi-snow"></i>
                                <small>AC</small>
                                <strong>ON</strong>
                            </div>

                            <div>
                                <i className="bi bi-camera-video-fill"></i>
                                <small>Camera</small>
                                <strong>ON</strong>
                            </div>
                        </div>
                    </div>
                </div>

            </section>

            {/* Features */}
            <section className="welcome-features" id="features">
                <div className="section-heading">
                    <span>OUR FEATURES</span>
                    <h2>Make Your Home Smarter</h2>
                    <p>Manage your smart home with simple and powerful tools.</p>
                </div>

                <div className="feature-grid">
                    <div className="feature-card">
                        <i className="bi bi-lightbulb-fill"></i>
                        <h5>Device Control</h5>
                        <p>Control your connected smart devices from one place.</p>
                    </div>

                    <div className="feature-card">
                        <i className="bi bi-graph-up-arrow"></i>
                        <h5>Energy Monitoring</h5>
                        <p>Monitor electricity usage and understand your consumption.</p>
                    </div>

                    <div className="feature-card">
                        <i className="bi bi-shield-check"></i>
                        <h5>Home Security</h5>
                        <p>Keep track of your home's connected security devices.</p>
                    </div>
                </div>
            </section>

            {/* About */}
            <section className="welcome-about" id="about">
                <div>
                    <span>ABOUT SMART HOME</span>
                    <h2>A Better Way to Manage Your Home</h2>
                    <p>
                        SmartHome IoT brings your connected devices together
                        in one platform. Monitor device status and manage
                        your smart home more conveniently.
                    </p>
                    <Link to="/register" className="about-btn">
                        Join Us Today <i className="bi bi-arrow-right"></i>
                    </Link>
                </div>
            </section>

            {/* Footer */}
            <footer className="welcome-footer">
                <div className="footer-main">
                    <div>
                        <Link to="/" className="footer-logo">
                            <i className="bi bi-house-gear-fill"></i>
                            SmartHome
                        </Link>
                        <p>
                            Making everyday living smarter,
                            easier, and more connected.
                        </p>
                    </div>

                    <div>
                        <h6>Quick Links</h6>
                        <a href="#home">Home</a>
                        <a href="#features">Features</a>
                        <a href="#about">About</a>
                    </div>

                    <div>
                        <h6>Account</h6>
                        <Link to="/login">Login</Link>
                        <Link to="/register">Register</Link>
                    </div>

                    <div>
                        <h6>Follow Us</h6>
                        <div className="footer-socials">
                            <a href="#facebook"><i className="bi bi-facebook"></i></a>
                            <a href="#instagram"><i className="bi bi-instagram"></i></a>
                            <a href="#github"><i className="bi bi-github"></i></a>
                        </div>
                    </div>
                </div>

                <div className="footer-bottom">
                    © 2026 SmartHome IoT. All rights reserved.
                </div>
            </footer>

        </div>
    );
}

export default Welcome;
