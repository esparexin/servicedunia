export default function FloatingButtons() {
    return (
        <>
            {/* WhatsApp */}
            <a
                href="https://wa.me/919876543210?text=Hi%2C%20I%20need%20a%20service%20at%20ServiceDunia"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat on WhatsApp"
                className="fab bottom-24 right-4 sm:right-6 w-14 h-14 bg-green-500 text-2xl"
                style={{ position: 'fixed', bottom: '6rem', right: '1.5rem' }}
            >
                💬
            </a>

            {/* Phone Call */}
            <a
                href="tel:+919876543210"
                aria-label="Call ServiceDunia"
                className="fab bottom-6 right-4 sm:right-6 w-14 h-14 bg-orange-500 text-2xl"
                style={{ position: 'fixed', bottom: '1.5rem', right: '1.5rem' }}
            >
                📞
            </a>
        </>
    );
}
