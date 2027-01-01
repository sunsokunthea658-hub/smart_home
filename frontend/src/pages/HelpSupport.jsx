
import { useState } from 'react';

const faqs = [
    {
        question: 'How do I add a new smart device?',
        answer: 'Open the Devices page and select Add Device. Follow the connection instructions to register your device.'
    },
    {
        question: 'How can I turn a device ON or OFF?',
        answer: 'Go to the Devices page and use the switch on the device card to change its status.'
    },
    {
        question: 'How can I monitor energy consumption?',
        answer: 'Open the Analytics page to review your weekly energy usage and device statistics.'
    },
    {
        question: 'Why is my device offline?',
        answer: 'Check whether the device has power and whether your Wi-Fi connection is working properly.'
    },
    {
        question: 'How can I change my account information?',
        answer: 'Visit Settings to update your name, email address, and notification preferences.'
    }
];

function HelpSupport() {
    const [openFaq, setOpenFaq] = useState(0);
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');

    const handleSubmit = (e) => {
        e.preventDefault();

        alert('Your support request has been submitted in this demo.');

        setSubject('');
        setMessage('');
    };

    return (
        <div className="help-support-page">

            {/* Support Banner */}
            <div className="support-banner">
                <div>
                    <span>SMART HOME SUPPORT</span>
                    <h2>How can we help you?</h2>
                    <p>
                        Find answers to common questions or contact our support team.
                    </p>
                </div>

                <i className="bi bi-headset"></i>
            </div>

            {/* FAQ Heading */}
            <div className="page-heading support-heading">
                <div>
                    <h2>Frequently Asked Questions</h2>
                    <p>Find quick answers about your SmartHome system.</p>
                </div>
            </div>

            {/* FAQ Accordion */}
            <div className="content-panel faq-panel">

                {faqs.map((faq, index) => (
                    <div className="faq-item" key={index}>

                        <button
                            type="button"
                            className="faq-question"
                            onClick={() =>
                                setOpenFaq(openFaq === index ? -1 : index)
                            }
                        >
                            <span>{faq.question}</span>

                            <i
                                className={`bi ${
                                    openFaq === index
                                        ? 'bi-chevron-up'
                                        : 'bi-chevron-down'
                                }`}
                            ></i>
                        </button>

                        {openFaq === index && (
                            <p className="faq-answer">
                                {faq.answer}
                            </p>
                        )}

                    </div>
                ))}

            </div>

            {/* Contact Support Form */}
            <div className="content-panel support-form-panel">

                <div className="panel-toolbar">
                    <div>
                        <h5>Contact Support</h5>
                        <p>
                            Send us your question or describe your problem.
                        </p>
                    </div>

                    <i className="bi bi-envelope-paper support-form-icon"></i>
                </div>

                <form onSubmit={handleSubmit}>

                    <div className="form-group">
                        <label>Subject</label>

                        <input
                            type="text"
                            className="form-control"
                            placeholder="Enter your subject"
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Message</label>

                        <textarea
                            className="form-control"
                            rows="5"
                            placeholder="Describe your problem..."
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            required
                        ></textarea>
                    </div>

                    <button type="submit" className="primary-action">
                        <i className="bi bi-send"></i>
                        Send Message
                    </button>

                </form>

            </div>

        </div>
    );
}

export default HelpSupport;
