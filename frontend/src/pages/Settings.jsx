
import { useState } from 'react';

function Settings() {
    // Load saved profile
    const savedProfile = JSON.parse(
        sessionStorage.getItem('profile') || 'null'
    );

    const [name, setName] = useState(savedProfile?.name || 'Admin');
    const [email, setEmail] = useState(
        savedProfile?.email || 'admin@smarthome.com'
    );

    // Load saved preferences
    const savedPreferences = JSON.parse(
        sessionStorage.getItem('preferences') || 'null'
    );

    const [preferences, setPreferences] = useState({
        notifications: savedPreferences?.notifications ?? true,
        emailAlerts: savedPreferences?.emailAlerts ?? false,
        energyReports: savedPreferences?.energyReports ?? true,
        darkMode: savedPreferences?.darkMode ?? false
    });

    // Toggle preference
    const togglePreference = (key) => {
        setPreferences(current => ({
            ...current,
            [key]: !current[key]
        }));
    };

    // Save settings
    const handleSave = (e) => {
        e.preventDefault();

        sessionStorage.setItem(
            'profile',
            JSON.stringify({ name, email })
        );

        sessionStorage.setItem(
            'preferences',
            JSON.stringify(preferences)
        );

        alert('Settings saved successfully!');
    };

    return (
        <div className="settings-page">

            {/* Page Heading */}
            <div className="page-heading">
                <div>
                    <h2>Settings</h2>
                    <p>Customize your SmartHome experience.</p>
                </div>
            </div>

            <form onSubmit={handleSave}>

                <div className="content-panel settings-panel">

                    {/* Profile Information */}
                    <div className="settings-section-heading">

                        <div className="settings-heading-icon">
                            <i className="bi bi-person"></i>
                        </div>

                        <div>
                            <h5>Profile Information</h5>
                            <p>
                                Update your personal account details.
                            </p>
                        </div>

                    </div>

                    <div className="settings-form-grid">

                        <div className="form-group">
                            <label htmlFor="profile-name">
                                Full Name
                            </label>

                            <input
                                id="profile-name"
                                type="text"
                                className="form-control"
                                value={name}
                                onChange={e => setName(e.target.value)}
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="profile-email">
                                Email Address
                            </label>

                            <input
                                id="profile-email"
                                type="email"
                                className="form-control"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                required
                            />
                        </div>

                    </div>

                    <div className="settings-divider"></div>

                    {/* Notifications */}
                    <div className="settings-section-heading">

                        <div className="settings-heading-icon">
                            <i className="bi bi-bell"></i>
                        </div>

                        <div>
                            <h5>Notifications</h5>
                            <p>
                                Choose which notifications you want to receive.
                            </p>
                        </div>

                    </div>

                    <div className="preference-list">

                        <Preference
                            title="Push Notifications"
                            description="Receive smart home activity notifications."
                            checked={preferences.notifications}
                            onChange={() =>
                                togglePreference('notifications')
                            }
                        />

                        <Preference
                            title="Email Alerts"
                            description="Receive important alerts through email."
                            checked={preferences.emailAlerts}
                            onChange={() =>
                                togglePreference('emailAlerts')
                            }
                        />

                        <Preference
                            title="Energy Reports"
                            description="Receive weekly energy consumption reports."
                            checked={preferences.energyReports}
                            onChange={() =>
                                togglePreference('energyReports')
                            }
                        />

                        <Preference
                            title="Dark Mode"
                            description="Use a darker appearance for the application."
                            checked={preferences.darkMode}
                            onChange={() =>
                                togglePreference('darkMode')
                            }
                        />

                    </div>

                    {/* Save Button */}
                    <div className="settings-save">

                        <button
                            type="submit"
                            className="primary-action"
                        >
                            <i className="bi bi-check-lg"></i>
                            Save Changes
                        </button>

                    </div>

                </div>

            </form>

        </div>
    );
}

// Reusable Preference Component
function Preference({
    title,
    description,
    checked,
    onChange
}) {
    return (
        <div className="preference-item">

            <div>
                <strong>{title}</strong>
                <p>{description}</p>
            </div>

            <label className="preference-switch">

                <input
                    type="checkbox"
                    checked={checked}
                    onChange={onChange}
                />

                <span></span>

            </label>

        </div>
    );
}

export default Settings;
