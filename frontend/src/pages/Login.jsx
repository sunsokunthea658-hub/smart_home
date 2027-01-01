
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthLayout from '../layouts/AuthLayout';
import { getErrorMessage, login } from '../services/api';
import { saveUser } from '../services/session';

function Login() {
    const navigate = useNavigate();

    const [showPassword, setShowPassword] = useState(false);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const [saving, setSaving] = useState(false);

    const handleLogin = async (e) => {
        e.preventDefault();
        setError('');

        if (!email.trim() || !password.trim()) {
            setError('Please enter your email and password.');
            return;
        }

        setSaving(true);

        try {
            const { access_token: token } = await login(email.trim(), password);

            saveUser({ email: email.trim(), token });
            navigate('/dashboard');
        } catch (err) {
            setError(getErrorMessage(err));
            setSaving(false);
        }
    };

    return (
        <AuthLayout
            title="Welcome Back!"
            subtitle="Sign in to manage your smart home."
        >

            <form onSubmit={handleLogin} className="auth-form">

                {error && (
                    <div className="auth-error">
                        <i className="bi bi-exclamation-circle-fill"></i>
                        {error}
                    </div>
                )}

                <div className="auth-input-group">
                    <label>Email Address</label>

                    <div className="auth-input-wrapper">
                        <i className="bi bi-envelope"></i>

                        <input
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                        />
                    </div>
                </div>

                <div className="auth-input-group">
                    <label>Password</label>

                    <div className="auth-input-wrapper">
                        <i className="bi bi-lock"></i>

                        <input
                            type={showPassword ? 'text' : 'password'}
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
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
                </div>

                <div className="auth-options">
                    <label className="remember-option">
                        <input type="checkbox" />
                        Remember me
                    </label>

                    <Link to="/forgot-password">
                        Forgot password?
                    </Link>
                </div>

                <button type="submit" className="auth-submit-btn" disabled={saving}>
                    {saving ? 'Signing in...' : 'Sign In'}
                    <i className="bi bi-arrow-right"></i>
                </button>

                <div className="auth-divider">
                    <span>OR</span>
                </div>

                <p className="auth-switch">
                    Don't have an account?
                    <Link to="/register"> Create Account</Link>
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

export default Login;
