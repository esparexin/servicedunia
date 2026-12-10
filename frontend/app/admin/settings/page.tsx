'use client';
import { useEffect, useState, useRef } from 'react';
import { getLogos, adminUploadLogo, resolveAssetUrl, type SiteSettings } from '@/lib/api';

export default function AdminSettingsPage() {
    const [logos, setLogos] = useState<SiteSettings>({});
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState<string | null>(null);
    const [loadError, setLoadError] = useState('');

    const token = () => localStorage.getItem('adminToken') || '';

    const load = async () => {
        setLoadError('');
        try {
            setLogos((await getLogos()).data);
        } catch (err: unknown) {
            setLogos({});
            setLoadError(err instanceof Error ? err.message : 'Failed to load settings');
        }
        setLoading(false);
    };

    useEffect(() => { load(); }, []);

    const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(type);
        try {
            await adminUploadLogo(token(), type, file);
            load();
            alert('Uploaded successfully!');
        } catch (err: unknown) {
            alert(err instanceof Error ? err.message : 'Failed to upload');
        } finally {
            setUploading(null);
            e.target.value = ''; // Reset input
        }
    };

    const logoTypes: Array<{ id: keyof Pick<SiteSettings, 'headerLogo' | 'footerLogo' | 'favicon'>; label: string; desc: string; size: string }> = [
        { id: 'headerLogo', label: 'Main Header Logo', desc: 'Displayed on the top navigation bar', size: 'Recommended: 500x150px (WebP/PNG)' },
        { id: 'footerLogo', label: 'Footer Logo', desc: 'Displayed in the dark footer section', size: 'Recommended: 500x150px (WebP/PNG, White version)' },
        { id: 'favicon', label: 'Favicon', desc: 'Browser tab icon', size: 'Recommended: 32x32px or 64x64px (ICO/PNG/WebP)' },
    ];

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-extrabold text-blue-900 mb-1">Site Settings</h1>
                    <p className="text-gray-500 text-sm font-medium">Update brand assets and core configuration.</p>
                </div>
            </div>

            {loadError && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm font-semibold">
                    {loadError}
                </div>
            )}

            {loading ? (
                <div className="h-40 flex items-center justify-center bg-white border border-blue-100 rounded-2xl">
                    <p className="text-blue-600 font-bold animate-pulse">Loading settings...</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {logoTypes.map(t => (
                        <div key={t.id} className="bg-white border border-blue-100 shadow-sm rounded-2xl p-6 flex flex-col items-center text-center hover:border-blue-300 transition-colors">
                            <h3 className="text-lg font-bold text-blue-900">{t.label}</h3>
                            <p className="text-sm text-gray-500 mb-4">{t.desc}</p>

                            <div className={`w-full max-w-xs h-32 rounded-xl flex items-center justify-center border-2 border-dashed ${logos[t.id] ? 'border-gray-200 bg-gray-50/50' : 'border-blue-200 bg-blue-50/50'} relative mb-4 p-4`}>
                                {logos[t.id] ? (
                                    <img src={resolveAssetUrl(logos[t.id]!)} alt={t.label} className="max-h-full max-w-full object-contain" />
                                ) : (
                                    <span className="text-4xl opacity-20">🖼️</span>
                                )}
                            </div>

                            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">{t.size}</p>

                            <input type="file" id={`upload-${t.id}`} accept="image/*" className="hidden" onChange={(e) => handleUpload(e, t.id)} disabled={uploading === t.id} />
                            <button
                                onClick={() => document.getElementById(`upload-${t.id}`)?.click()}
                                disabled={uploading === t.id}
                                className="bg-blue-50 text-blue-700 hover:bg-blue-100 px-6 py-2.5 rounded-xl font-bold text-sm shadow-sm transition-all w-full md:w-auto"
                            >
                                {uploading === t.id ? 'Uploading...' : logos[t.id] ? 'Change Image' : 'Upload Image'}
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
