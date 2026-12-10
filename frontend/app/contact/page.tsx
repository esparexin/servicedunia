import { BUSINESS_SETTINGS, buildWhatsAppUrl } from '@servicedunia/contracts';

export default function ContactPage() {
    const whatsappDiagnosisUrl = buildWhatsAppUrl();

    const contactItems = [
        { icon: '📍', title: 'Location', lines: [`${BUSINESS_SETTINGS.address.city}, ${BUSINESS_SETTINGS.address.district} District`, `${BUSINESS_SETTINGS.address.state} - ${BUSINESS_SETTINGS.address.postalCode}`] },
        { icon: '📞', title: 'Phone / WhatsApp', lines: [BUSINESS_SETTINGS.phoneDisplay], link: BUSINESS_SETTINGS.phoneHref },
        { icon: '✉️', title: 'Email', lines: [BUSINESS_SETTINGS.email], link: `mailto:${BUSINESS_SETTINGS.email}` },
        { icon: '🕐', title: 'Working Hours', lines: [BUSINESS_SETTINGS.openingHours.label, 'Sunday: Closed'] },
    ];

    return (
        <div className="max-w-4xl mx-auto px-4 sm:px-6 section-pad lg:text-[17px]">
            <div className="text-center mb-6 sm:mb-8">
                <h1 className="font-extrabold mb-1.5 text-blue-900">
                    Contact <span className="text-gradient">Us</span>
                </h1>
                <p className="text-gray-600 text-base lg:text-lg font-medium">
                    Message us on WhatsApp for a free diagnosis or call our {BUSINESS_SETTINGS.address.city} support desk.
                </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 mb-6">
                <a
                    href={whatsappDiagnosisUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 bg-[#25D366] hover:bg-[#128C7E] text-white py-3.5 rounded-xl font-bold text-center transition-all shadow-sm text-base hover:shadow-md"
                >
                    WhatsApp Free Diagnosis
                </a>
                <a
                    href={BUSINESS_SETTINGS.phoneHref}
                    className="flex-1 gradient-accent text-white py-3.5 rounded-xl font-bold text-center hover:shadow-md transition-all text-base"
                >
                    Call Now
                </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {contactItems.map((c) => (
                    <div key={c.title} className="bg-white border border-blue-100 shadow-sm rounded-2xl p-5 flex gap-3">
                        <span className="text-2xl flex-shrink-0">{c.icon}</span>
                        <div>
                            <h2 className="font-bold text-blue-900 text-base lg:text-lg mb-0.5">{c.title}</h2>
                            {c.lines.map((line) =>
                                c.link ? (
                                    <a key={line} href={c.link} className="block text-orange-600 hover:text-orange-700 font-medium transition-colors text-base">
                                        {line}
                                    </a>
                                ) : (
                                    <p key={line} className="text-gray-600 text-sm lg:text-base font-medium">{line}</p>
                                )
                            )}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
}
