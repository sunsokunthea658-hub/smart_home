
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';

function Register() {
    const navigate = useNavigate();

    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        password: '',
        confirmPassword: ''
    });

    const [agree, setAgree] = useState(false);
    const [error, setError] = useState('');

    const handleChange = (e) => {
        const { name, value } = e.target;

        setFormData({
            ...formData,
            [name]: value
        });
    };

    const handleRegister = (e) => {
        e.preventDefault();
        setError('');

        if (formData.password.length < 8) {
            setError('Password must contain at least 8 characters.');
            return;
        }

        if (formData.password !== formData.confirmPassword) {
            setError('Passwords do not match.');
            return;
        }

        if (!agree) {
            setError('Please accept the Terms and Conditions.');
            return;
        }

        // Temporary frontend registration
        const user = {
            name: formData.name.trim(),
            email: formData.email.trim()
        };

        sessionStorage.setItem('user', JSON.stringify(user));

        navigate('/dashboard');
    };

    return (
        <AuthLayout
            title="Create Account"
            subtitle="Join SmartHome and start your smart living journey."
        >

            <form onSubmit={handleRegister} className="auth-form">

                {error && (
                    <div className="auth-error">
                        <i className="bi bi-exclamation-circle-fill"></i>
                        {error}
                    </div>
                )}

                {/* Full Name */}
                <div className="auth-input-group">
                    <label>Full Name</label>

                    <div className="auth-input-wrapper">
                        <i className="bi bi-person"></i>

                        <input
                            type="text"
                            name="name"
                            placeholder="Enter your full name"
                            value={formData.name}
                            onChange={handleChange}
                            required
                        />
                    </div>
                </div>

                {/* Email */}
                <div className="auth-input-group">
                    <label>Email Address</label>

                    <div className="auth-input-wrapper">
                        <i className="bi bi-envelope"></i>

                        <input
                            type="email"
                            name="email"
                            placeholder="Enter your email"
                            value={formData.email}
                            onChange={handleChange}
                            required
                        />
                    </div>
                </div>

                {/* Password */}
                <div className="auth-input-group">
                    <label>Password</label>

                    <div className="auth-input-wrapper">
                        <i className="bi bi-lock"></i>

                        <input
                            type={showPassword ? 'text' : 'password'}
                            name="password"
                            placeholder="Create a password"
                            value={formData.password}
                            onChange={handleChange}
                            minLength={8}
                            required
                        />

                        <button
                            type="button"
                            className="password-toggle"
                            onClick={() => setShowPassword(!showPassword)}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                        >
                            <i className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                        </button>
                    </div>

                    <small className="auth-help-text">
                        Password must be at least 8 characters.
                    </small>
                </div>

                {/* Confirm Password */}
                <div className="auth-input-group">
                    <label>Confirm Password</label>

                    <div className="auth-input-wrapper">
                        <i className="bi bi-shield-lock"></i>

                        <input
                            type={showConfirm ? 'text' : 'password'}
                            name="confirmPassword"
                            placeholder="Confirm your password"
                            value={formData.confirmPassword}
                            onChange={handleChange}
                            required
                        />

                        <button
                            type="button"
                            className="password-toggle"
                            onClick={() => setShowConfirm(!showConfirm)}
                            aria-label={showConfirm ? 'Hide password' : 'Show password'}
                        >
                            <i className={`bi ${showConfirm ? 'bi-eye-slash' : 'bi-eye'}`}></i>
                        </button>
                    </div>
                </div>

                {/* Terms */}
                <label className="terms-option">
                    <input
                        type="checkbox"
                        checked={agree}
                        onChange={(e) => setAgree(e.target.checked)}
                    />

                    <span>
                        I agree to the <a href="#terms">Terms and Conditions</a>
                        {' '}and <a href="#privacy">Privacy Policy</a>.
                    </span>
                </label>

                <button type="submit" className="auth-submit-btn">
                    Create Account
                    <i className="bi bi-arrow-right"></i>
                </button>

                <p className="auth-switch">
                    Already have an account?
                    <Link to="/login"> Sign In</Link>
                </p>

            </form>

            <div className="auth-back-home">
                <Link to="/">
                    <i className="bi bi-arrow-left"></i>
                    Back to Home
                </Link>
            </div>

        </AuthLayout>
    );
}

export default Register;
