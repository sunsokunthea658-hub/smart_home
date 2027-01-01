import { useCallback, useEffect, useState } from 'react';

import { getErrorMessage, getLatestSensorReading } from '../services/api';
import {
    addBoard,
    deleteBoard,
    getBoards,
    getPinOptions,
    updateBoard
} from '../services/boardService';

const REFRESH_MS = 3000;

// Each part that needs a pin, and which kind of pin it can use
const pinFields = [
    ...[0, 1, 2, 3].map(index => ({
        id: `relay-${index}`,
        label: `Relay ${index + 1}`,
        kind: 'output',
        get: config => config.relay_pins[index],
        set: (config, pin) => ({
            ...config,
            relay_pins: config.relay_pins.map(
                (old, i) => (i === index ? pin : old)
            )
        })
    })),
    ...[
        ['dht_pin', 'DHT11 (temperature)', 'output'],
        ['pir_pin', 'Motion sensor (PIR)', 'input'],
        ['touch_pin', 'Touch sensor', 'input'],
        ['solar_pin', 'Solar voltage', 'analog']
    ].map(([key, label, kind]) => ({
        id: key,
        label,
        kind,
        get: config => config[key],
        set: (config, pin) => ({ ...config, [key]: pin })
    }))
];

// What can switch a relay by itself
const relayModes = {
    none: 'Nothing (app and touch only)',
    motion: 'Motion',
    motion_dark: 'Motion, only when it is dark',
    dark: 'Sunlight: on when it is dark',
    bright: 'Sunlight: on when it is bright',
    hot: 'Temperature: on when it is hot'
};

const numberOrEmpty = (e) =>
    (e.target.value === '' ? '' : Number(e.target.value));

const describeStatus = (board) => {
    if (!board.paired) return 'Waiting for setup';
    if (board.online) return 'Online';

    return `Offline, last seen ${new Date(board.last_seen).toLocaleString()}`;
};

function Boards() {
    const [boards, setBoards] = useState([]);
    const [pins, setPins] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [actionError, setActionError] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [name, setName] = useState('');
    const [saving, setSaving] = useState(false);
    const [pairing, setPairing] = useState(null);
    const [editingId, setEditingId] = useState(null);

    const loadBoards = useCallback(async () => {
        try {
            const data = await getBoards();

            // The page is newer than the running backend
            if (data.some(board => board.config && !board.config.relay_modes)) {
                setBoards([]);
                setLoadError(
                    'The backend is running old code. Stop it with Ctrl+C, ' +
                    'start it again, and this page will load by itself.'
                );
                return;
            }

            setBoards(data);
            setLoadError('');
        } catch (error) {
            setLoadError(getErrorMessage(error));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const firstLoad = setTimeout(loadBoards, 0);
        const timer = setInterval(loadBoards, REFRESH_MS);

        return () => {
            clearTimeout(firstLoad);
            clearInterval(timer);
        };
    }, [loadBoards]);

    // Load the pin lists, again if the server could not be reached
    useEffect(() => {
        if (pins || loadError) return;

        getPinOptions().then(setPins).catch(() => {});
    }, [pins, loadError]);

    const handleAdd = async (e) => {
        e.preventDefault();
        setSaving(true);
        setActionError('');

        try {
            setPairing(await addBoard(name.trim()));
            setName('');
            setShowForm(false);
            await loadBoards();
        } catch (error) {
            setActionError(`Board not added. ${getErrorMessage(error)}`);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (board) => {
        const confirmed = window.confirm(
            `Delete "${board.name}"? The ESP32 must be set up again before ` +
            'you can use it. Its relays stay in Devices.'
        );

        if (!confirmed) return;

        setActionError('');

        try {
            await deleteBoard(board.id);
            if (pairing?.id === board.id) setPairing(null);
            await loadBoards();
        } catch (error) {
            setActionError(
                `${board.name} was not deleted. ${getErrorMessage(error)}`
            );
        }
    };

    const pairedNow = boards.find(
        board => board.id === pairing?.id
    )?.paired;

    return (
        <div className="boards-page">

            {/* Page Heading */}
            <div className="page-heading">
                <div>
                    <h2>ESP32 Boards</h2>
                    <p>Connect your ESP32 and choose its pins.</p>
                </div>

                <button
                    className="primary-action"
                    onClick={() => setShowForm(open => !open)}
                    aria-expanded={showForm}
                >
                    <i className={`bi ${showForm ? 'bi-x-lg' : 'bi-plus-lg'}`}></i>
                    {showForm ? 'Close' : 'Add board'}
                </button>
            </div>

            {(actionError || loadError) && (
                <div className="alert alert-danger" role="alert">
                    {actionError || loadError}
                </div>
            )}

            {/* Add Board Form */}
            {showForm && (
                <form className="content-panel mb-4" onSubmit={handleAdd}>
                    <div className="form-group">
                        <label htmlFor="board-name">Name</label>

                        <input
                            id="board-name"
                            className="form-control"
                            placeholder="Living room board"
                            maxLength={100}
                            pattern=".*\S.*"
                            required
                            value={name}
                            onChange={e => setName(e.target.value)}
                        />
                    </div>

                    <button className="primary-action" disabled={saving}>
                        {saving ? 'Adding...' : 'Get pairing code'}
                    </button>
                </form>
            )}

            {/* Setup Steps */}
            {pairing && (
                <PairingSteps
                    pairing={pairing}
                    paired={pairedNow}
                    onClose={() => setPairing(null)}
                />
            )}

            {/* Boards */}
            {boards.map(board => (
                <div className="content-panel mb-4" key={board.id}>
                    <div className="panel-toolbar">
                        <div>
                            <h5>{board.name}</h5>
                            <p>{describeStatus(board)}</p>
                        </div>

                        <div className="d-flex gap-2">
                            {board.paired && (
                                <button
                                    className="btn btn-outline-primary btn-sm"
                                    disabled={!pins}
                                    aria-expanded={editingId === board.id}
                                    onClick={() => setEditingId(
                                        editingId === board.id ? null : board.id
                                    )}
                                >
                                    {editingId === board.id ? 'Close' : 'Settings'}
                                </button>
                            )}

                            <button
                                className="btn btn-outline-danger btn-sm"
                                onClick={() => handleDelete(board)}
                            >
                                Delete
                            </button>
                        </div>
                    </div>

                    <ConfigStatus board={board} />

                    {editingId === board.id && pins && (
                        <PinForm
                            board={board}
                            pins={pins}
                            onSaved={async () => {
                                setEditingId(null);
                                await loadBoards();
                            }}
                        />
                    )}

                    {editingId !== board.id && board.config && (
                        <dl className="board-pins">
                            {pinFields.map((field, index) => (
                                <div key={field.id}>
                                    <dt>{field.label}</dt>
                                    <dd>GPIO {field.get(board.config)}</dd>
                                    {index < 4 && board.config.relay_modes[index] !== 'none' && (
                                        <dd className="board-rule">
                                            {relayModes[board.config.relay_modes[index]]}
                                        </dd>
                                    )}
                                </div>
                            ))}
                        </dl>
                    )}
                </div>
            ))}

            {boards.length === 0 && !loadError && (
                <div className="content-panel">
                    <p className="empty-message">
                        {loading
                            ? 'Loading boards...'
                            : 'No boards yet. Choose "Add board" to connect your ESP32.'}
                    </p>
                </div>
            )}

        </div>
    );
}

function PairingSteps({ pairing, paired, onClose }) {
    if (paired) {
        return (
            <div className="alert alert-success d-flex justify-content-between align-items-center">
                <span>
                    {pairing.name} is connected. Its relays are in Devices.
                </span>

                <button className="btn btn-sm btn-outline-success" onClick={onClose}>
                    Close
                </button>
            </div>
        );
    }

    return (
        <div className="content-panel mb-4">
            <div className="panel-toolbar">
                <div>
                    <h5>Connect {pairing.name}</h5>
                    <p>
                        The code works once, for {pairing.pairing_minutes} minutes.
                        It is not shown again after you leave this page.
                    </p>
                </div>

                <button className="btn btn-outline-secondary btn-sm" onClick={onClose}>
                    Close
                </button>
            </div>

            <dl className="pairing-values">
                <div>
                    <dt>Pairing code</dt>
                    <dd>
                        {pairing.pairing_code.slice(0, 4)}-{pairing.pairing_code.slice(4)}
                    </dd>
                </div>

                <div>
                    <dt>Server address</dt>
                    <dd>
                        {pairing.server_address ??
                            "http://(this computer's WiFi address):8000"}
                    </dd>
                </div>
            </dl>

            <ol className="mb-0">
                <li>Power on the ESP32.</li>
                <li>
                    On your phone, join the WiFi <strong>SmartHome-Setup</strong>.
                    The password is <strong>smarthome</strong>.
                </li>
                <li>
                    The setup page opens by itself. If not, open{' '}
                    <strong>http://192.168.4.1</strong>.
                </li>
                <li>
                    Enter your WiFi and the two values above, check the pins,
                    and save.
                </li>
            </ol>
        </div>
    );
}

function ConfigStatus({ board }) {
    if (board.config_error) {
        return (
            <div className="alert alert-danger">
                The ESP32 refused the new settings: {board.config_error}
            </div>
        );
    }

    if (board.paired && !board.config_applied) {
        return (
            <div className="alert alert-info">
                {board.online
                    ? 'Sending the new settings to the ESP32...'
                    : 'The ESP32 gets the new settings when it is online again.'}
            </div>
        );
    }

    return null;
}

function PinForm({ board, pins, onSaved }) {
    const [config, setConfig] = useState(board.config);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [reading, setReading] = useState(null);

    // Live values, to help choose the "dark" and "hot" limits
    useEffect(() => {
        const load = () => getLatestSensorReading()
            .then(setReading)
            .catch(() => setReading(null));
        const firstLoad = setTimeout(load, 0);
        const timer = setInterval(load, REFRESH_MS);

        return () => {
            clearTimeout(firstLoad);
            clearInterval(timer);
        };
    }, []);

    const uses = (...modes) =>
        config.relay_modes.some(mode => modes.includes(mode));

    const setRelay = (key, index, value) => setConfig({
        ...config,
        [key]: config[key].map((old, i) => (i === index ? value : old))
    });

    const usedPins = pinFields.map(field => field.get(config));

    const handleSave = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError('');

        try {
            await updateBoard(board.id, { config });
            await onSaved();
        } catch (err) {
            setError(`Settings not saved. ${getErrorMessage(err)}`);
            setSaving(false);
        }
    };

    return (
        <form onSubmit={handleSave}>
            {error && (
                <div className="alert alert-danger" role="alert">{error}</div>
            )}

            <h6 className="mb-3">What controls each relay</h6>

            <div className="settings-form-grid">
                {config.relay_modes.map((mode, index) => (
                    <div className="form-group" key={index}>
                        <label htmlFor={`mode-${index}-${board.id}`}>
                            Relay {index + 1}
                        </label>

                        <select
                            id={`mode-${index}-${board.id}`}
                            className="form-control"
                            value={mode}
                            onChange={e =>
                                setRelay('relay_modes', index, e.target.value)
                            }
                        >
                            {Object.entries(relayModes).map(([value, text]) => (
                                <option key={value} value={value}>{text}</option>
                            ))}
                        </select>

                        <label className="relay-touch">
                            <input
                                type="checkbox"
                                checked={config.touch_relays[index]}
                                onChange={e =>
                                    setRelay('touch_relays', index, e.target.checked)
                                }
                            />
                            Touch sensor switches it too
                        </label>
                    </div>
                ))}

                {uses('motion', 'motion_dark') && (
                    <div className="form-group">
                        <label htmlFor={`motion-off-${board.id}`}>
                            Motion: turn off after (seconds without motion)
                        </label>

                        <input
                            id={`motion-off-${board.id}`}
                            className="form-control"
                            type="number"
                            min={5}
                            max={3600}
                            required
                            value={config.motion_off_seconds}
                            onChange={e => setConfig({
                                ...config,
                                motion_off_seconds: numberOrEmpty(e)
                            })}
                        />
                    </div>
                )}

                {uses('motion_dark', 'dark', 'bright') && (
                    <div className="form-group">
                        <label htmlFor={`dark-${board.id}`}>
                            Sunlight: dark below (volts)
                        </label>

                        <input
                            id={`dark-${board.id}`}
                            className="form-control"
                            type="number"
                            min={0.1}
                            max={9}
                            step={0.01}
                            required
                            value={config.dark_volts}
                            onChange={e => setConfig({
                                ...config,
                                dark_volts: numberOrEmpty(e)
                            })}
                        />

                        <small className="text-muted">
                            Solar panel now: {reading?.solar_voltage ?? '--'} V.
                            Cover the panel and wait 30 seconds to see its dark
                            value, then choose a number between the two.
                        </small>
                    </div>
                )}

                {uses('hot') && (
                    <div className="form-group">
                        <label htmlFor={`hot-${board.id}`}>
                            Temperature: hot from (°C)
                        </label>

                        <input
                            id={`hot-${board.id}`}
                            className="form-control"
                            type="number"
                            min={10}
                            max={50}
                            required
                            value={config.hot_celsius}
                            onChange={e => setConfig({
                                ...config,
                                hot_celsius: numberOrEmpty(e)
                            })}
                        />

                        <small className="text-muted">
                            Now: {reading?.temperature ?? '--'} °C. Turns off when
                            it is 2 °C cooler.
                        </small>
                    </div>
                )}
            </div>

            <div className="settings-divider"></div>

            <h6 className="mb-3">Pins</h6>

            <div className="settings-form-grid">
                {pinFields.map(field => {
                    const current = field.get(config);

                    return (
                        <div className="form-group" key={field.id}>
                            <label htmlFor={`${field.id}-${board.id}`}>
                                {field.label}
                            </label>

                            <select
                                id={`${field.id}-${board.id}`}
                                className="form-control"
                                value={current}
                                onChange={e => setConfig(
                                    field.set(config, Number(e.target.value))
                                )}
                            >
                                {/* Only pins that no other part uses */}
                                {pins[field.kind]
                                    .filter(pin =>
                                        pin === current || !usedPins.includes(pin)
                                    )
                                    .map(pin => (
                                        <option key={pin} value={pin}>
                                            GPIO {pin}
                                        </option>
                                    ))}
                            </select>
                        </div>
                    );
                })}

                <div className="form-group">
                    <label htmlFor={`active-low-${board.id}`}>
                        Relays switch on when the pin is
                    </label>

                    <select
                        id={`active-low-${board.id}`}
                        className="form-control"
                        value={config.relay_active_low ? 'low' : 'high'}
                        onChange={e => setConfig({
                            ...config,
                            relay_active_low: e.target.value === 'low'
                        })}
                    >
                        <option value="low">LOW (most relay boards)</option>
                        <option value="high">HIGH</option>
                    </select>
                </div>
            </div>

            <p className="text-muted small">
                Turn off the power before you move a wire. The ESP32 restarts to
                use the new settings, and the relays switch off for a few seconds.
            </p>

            <button className="primary-action" disabled={saving}>
                {saving ? 'Saving...' : 'Save settings'}
            </button>
        </form>
    );
}

export default Boards;
