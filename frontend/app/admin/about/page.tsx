'use client';
import { useEffect, useState, useRef } from 'react';
import { adminGetAbout, adminUpdateAbout, adminUploadFile, type AboutStatus } from '@/lib/api';

export default function AdminAboutPage() {
    const [form, setForm] = useState<{ description: string; mission: string; vision: string; serviceArea: string; image: string; status: AboutStatus }>({ description: '', mission: '', vision: '', serviceArea: '', image: '', status: 'DRAFT' });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [loadError, setLoadError] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);

    const token = () => localStorage.getItem('adminToken') || '';
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';

    const load = async () => {
        const authToken = token();
        if (!authToken) {
            setLoadError('Admin session is missing. Please login again.');
            setLoading(false);
            return;
        }

        setLoadError('');
        try {
            const res = await adminGetAbout(authToken);
            if (res.data) setForm({
                description: res.data.description || '',
                mission: res.data.mission || '',
                vision: res.data.vision || '',
                serviceArea: res.data.serviceArea || '',
                image: res.data.image || '',
                status: res.data.status || 'DRAFT'
            });
        } catch (err: unknown) {
            setLoadError(err instanceof Error ? err.message : 'Failed to load About page data');
        }
        setLoading(false);
    };

    useEffect(() => { load(); }, []);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            await adminUpdateAbout(token(), form);
            alert('About Us settings saved successfully!');
            load();
        } catch (err: unknown) {
            alert(err instanceof Error ? err.message : 'Failed to save settings.');
        } finally {
            setSaving(false);
        }
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        try {
            const res = await adminUploadFile(token(), file, '/admin/blog/upload'); // Recycling blog upload endpoint since it's just a general image
            if (res.success && res.data.url) {
                setForm(f => ({ ...f, image: res.data.url }));
            }
        } catch (err: unknown) {
            alert(err instanceof Error ? err.message : 'File upload failed');
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    if (loading) return <div className="p-10 text-center"><p className="text-blue-600 font-bold animate-pulse">Loading About Us content...</p></div>;

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-extrabold text-blue-900 mb-1">About Us Management</h1>
                    <p className="text-gray-500 text-sm font-medium">Update company description, mission, and vision.</p>
                </div>
                <button onClick={handleSubmit} disabled={saving} className="bg-orange-500 hover:bg-orange-600 text-white px-6 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all">
                    {saving ? 'Saving...' : '💾 Save Changes'}
                </button>
            </div>

            {loadError && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm font-semibold">
                    {loadError}
                </div>
            )}

            <form onSubmit={handleSubmit} className="bg-white border border-blue-100 shadow-sm rounded-2xl p-6 lg:p-8 animate-in fade-in slide-in-from-top-4 duration-300">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Main Content */}
                    <div className="col-span-1 lg:col-span-2 space-y-6">
                        <div>
                            <label className="block text-sm font-bold text-blue-900 mb-2">Company Description</label>
                            <p className="text-xs text-gray-500 mb-2">A comprehensive overview of ServiceDunia.</p>
                            <textarea required rows={6} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 text-sm focus:outline-none focus:border-blue-500 resize-y" />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-bold text-blue-900 mb-2">Our Mission</label>
                                <textarea rows={4} value={form.mission} onChange={e => setForm(f => ({ ...f, mission: e.target.value }))}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 text-sm focus:outline-none focus:border-blue-500 resize-none" />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-blue-900 mb-2">Our Vision</label>
                                <textarea rows={4} value={form.vision} onChange={e => setForm(f => ({ ...f, vision: e.target.value }))}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 text-sm focus:outline-none focus:border-blue-500 resize-none" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-blue-900 mb-2">Service Area Coverage</label>
                            <input value={form.serviceArea} onChange={e => setForm(f => ({ ...f, serviceArea: e.target.value }))}
                                placeholder="e.g. Macherla, Guntur District, Andhra Pradesh"
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                    </div>

                    {/* Sidebar */}
                    <div className="space-y-6">
                        <div className="bg-gray-50 p-5 rounded-2xl border border-gray-200">
                            <h3 className="text-sm font-bold text-blue-900 mb-4">Publish Status</h3>
                            <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as AboutStatus }))}
                                className="w-full bg-white border border-gray-300 rounded-xl px-4 py-2.5 text-gray-900 font-bold focus:outline-none focus:border-blue-500">
                                <option value="DRAFT">DRAFT - Hidden from public</option>
                                <option value="PUBLISHED">PUBLISHED - Visible to public</option>
                            </select>
                        </div>

                        <div className="bg-blue-50/50 p-5 rounded-2xl border border-blue-100">
                            <h3 className="text-sm font-bold text-blue-900 mb-4">Company Image</h3>

                            {form.image && (
                                <div className="mb-4 rounded-xl overflow-hidden shadow-sm border border-blue-200 flex justify-center">
                                    <img src={`${API_BASE_URL}${form.image}`} alt="About Us" className="max-w-full h-auto object-cover max-h-48" />
                                </div>
                            )}

                            <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleImageUpload} />

                            <div className="flex flex-col gap-2">
                                <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading}
                                    className="bg-white border border-blue-200 text-blue-700 hover:bg-blue-50 px-4 py-2.5 rounded-xl font-bold shadow-sm transition-colors text-sm w-full">
                                    {uploading ? 'Uploading...' : form.image ? 'Change Image' : 'Upload Image'}
                                </button>
                                {form.image && (
                                    <button type="button" onClick={() => setForm(f => ({ ...f, image: '' }))}
                                        className="text-red-500 text-xs font-bold hover:underline">
                                        Remove Image
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </form>
        </div>
    );
}

