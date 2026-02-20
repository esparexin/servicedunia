'use client';
import { useEffect, useState } from 'react';
import { adminGetServices, adminGetCategories, adminCreateService, adminUpdateService, adminToggleServicePopular, adminToggleServiceActive, adminDeleteService, Service, Category } from '@/lib/api';

export default function AdminServicesPage() {
    const [services, setServices] = useState<Service[]>([]);
    const [categories, setCategories] = useState<Category[]>([]);
    const [form, setForm] = useState({ title: '', categoryId: '', shortDescription: '', price: '', seoTitle: '', seoDescription: '', isPopular: false });
    const [editId, setEditId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [loadError, setLoadError] = useState('');

    const token = () => localStorage.getItem('adminToken') || '';

    const load = async () => {
        const authToken = token();
        if (!authToken) {
            setLoadError('Admin session is missing. Please login again.');
            setLoading(false);
            return;
        }

        setLoadError('');
        try {
            const [sRes, cRes] = await Promise.all([adminGetServices(authToken), adminGetCategories(authToken)]);
            setServices(sRes.data);
            setCategories(cRes.data);
        } catch (err: unknown) {
            setServices([]);
            setCategories([]);
            setLoadError(err instanceof Error ? err.message : 'Failed to load services');
        }
        setLoading(false);
    };

    useEffect(() => { load(); }, []);

    const resetForm = () => { setForm({ title: '', categoryId: '', shortDescription: '', price: '', seoTitle: '', seoDescription: '', isPopular: false }); setEditId(null); setShowForm(false); };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editId) await adminUpdateService(token(), editId, form);
            else await adminCreateService(token(), form);
            resetForm();
            load();
        } catch (err: unknown) {
            alert(err instanceof Error ? err.message : 'Failed to save service');
        }
    };

    const startEdit = (s: Service) => {
        const catId = typeof s.category === 'object' ? s.category._id : s.category;
        setForm({ title: s.title, categoryId: catId, shortDescription: s.shortDescription || '', price: s.price || '', seoTitle: s.seoTitle || '', seoDescription: s.seoDescription || '', isPopular: s.isPopular });
        setEditId(s._id);
        setShowForm(true);
    };

    // Filter services
    const filteredServices = services.filter(s => s.title.toLowerCase().includes(searchTerm.toLowerCase()));

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-extrabold text-blue-900 mb-1">Manage Services</h1>
                    <p className="text-gray-500 text-sm font-medium">Add, edit, and organize your service offerings.</p>
                </div>
                <button onClick={() => { resetForm(); setShowForm(v => !v); }} className="bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all">
                    {showForm ? 'Cancel' : '+ Add Service'}
                </button>
            </div>

            {loadError && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm font-semibold">
                    {loadError}
                </div>
            )}

            {/* Search */}
            {!showForm && (
                <div className="bg-white border border-blue-100 rounded-xl p-2 shadow-sm flex items-center max-w-md">
                    <span className="pl-3 text-gray-400">ðŸ”</span>
                    <input
                        type="text"
                        placeholder="Search services..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-transparent border-none px-3 py-2 text-sm focus:outline-none focus:ring-0 text-gray-800"
                    />
                </div>
            )}

            {showForm && (
                <form onSubmit={handleSubmit} className="bg-white border border-blue-100 shadow-sm rounded-2xl p-6 grid grid-cols-1 md:grid-cols-2 gap-5 animate-in fade-in slide-in-from-top-4 duration-300">
                    <h2 className="col-span-full text-lg font-bold text-blue-900 mb-2 border-b border-gray-100 pb-2">{editId ? 'Edit Service' : 'Create New Service'}</h2>

                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-gray-700 mb-1">Service Title *</label>
                            <input required placeholder="e.g. Keyboard Replacement" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-700 mb-1">Category *</label>
                            <select required value={form.categoryId} onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 text-sm focus:outline-none focus:border-blue-500">
                                <option value="">Select category</option>
                                {categories.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-700 mb-1">Price (Optional)</label>
                            <input placeholder="e.g. â‚¹500 â€“ â‚¹2,000" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))}
                                className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 text-sm focus:outline-none focus:border-blue-500" />
                        </div>
                        <div className="flex items-center gap-3 bg-orange-50 p-3 rounded-xl border border-orange-100">
                            <input type="checkbox" id="isPopular" checked={form.isPopular} onChange={e => setForm(f => ({ ...f, isPopular: e.target.checked }))} className="w-4 h-4 text-orange-600 focus:ring-orange-500 border-gray-300 rounded" />
                            <label htmlFor="isPopular" className="text-sm font-bold text-orange-900">Mark as Popular Service</label>
                        </div>
                    </div>

                    <div className="space-y-4 bg-blue-50/50 p-4 rounded-xl border border-blue-50">
                        <h3 className="text-sm font-bold text-blue-900 flex items-center gap-2"><span>ðŸ”</span> SEO Configuration</h3>
                        <div>
                            <label className="block text-xs font-bold text-gray-700 mb-1">SEO Title (max 70 chars)</label>
                            <input placeholder="Best Keyboard Repair in Macherla" value={form.seoTitle} onChange={e => setForm(f => ({ ...f, seoTitle: e.target.value }))}
                                className="w-full bg-white border border-blue-100 rounded-xl px-4 py-2.5 text-gray-900 text-sm focus:outline-none focus:border-blue-500" maxLength={70} />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-700 mb-1">SEO Description (max 160 chars)</label>
                            <textarea placeholder="Get fast and reliable keyboard repair services..." value={form.seoDescription} onChange={e => setForm(f => ({ ...f, seoDescription: e.target.value }))}
                                className="w-full bg-white border border-blue-100 rounded-xl px-4 py-2.5 text-gray-900 text-sm focus:outline-none focus:border-blue-500 h-28 resize-none" maxLength={160} />
                        </div>
                    </div>

                    <div className="col-span-full">
                        <label className="block text-xs font-bold text-gray-700 mb-1">Short Description</label>
                        <textarea placeholder="Brief snippet shown on cards..." value={form.shortDescription} onChange={e => setForm(f => ({ ...f, shortDescription: e.target.value }))}
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 text-sm focus:outline-none focus:border-blue-500 h-24 resize-none" />
                    </div>

                    <div className="col-span-full flex gap-3 mt-4 pt-4 border-t border-gray-100">
                        <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all">
                            {editId ? 'Update Service' : 'Add Service'}
                        </button>
                        <button type="button" onClick={resetForm} className="bg-gray-100 text-gray-600 hover:bg-gray-200 px-6 py-2.5 rounded-xl text-sm font-bold transition-colors">
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            {loading ? (
                <div className="h-40 flex items-center justify-center bg-white border border-blue-100 rounded-2xl">
                    <p className="text-blue-600 font-bold animate-pulse">Loading services...</p>
                </div>
            ) : (
                <div className="bg-white border border-blue-100 shadow-sm rounded-2xl overflow-hidden">
                    {filteredServices.length === 0 ? (
                        <div className="p-10 text-center text-gray-500 font-medium">No services found.</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm whitespace-nowrap">
                                <thead className="bg-gray-50 border-b border-blue-100 text-gray-600 font-bold text-xs uppercase tracking-wider">
                                    <tr>
                                        <th className="px-6 py-4">Service Details</th>
                                        <th className="px-6 py-4">Status & Popularity</th>
                                        <th className="px-6 py-4">Price</th>
                                        <th className="px-6 py-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {filteredServices.map(s => {
                                        const cat = typeof s.category === 'object' ? s.category : null;
                                        return (
                                            <tr key={s._id} className="hover:bg-blue-50/30 transition-colors group">
                                                <td className="px-6 py-4">
                                                    <p className="font-extrabold text-blue-900 text-[15px]">{s.title}</p>
                                                    <p className="text-gray-500 font-medium text-xs mt-0.5">{cat?.name || 'Uncategorized'}</p>
                                                </td>
                                                <td className="px-6 py-4 space-x-2">
                                                    <button
                                                        onClick={() => { adminToggleServiceActive(token(), s._id).then(load).catch((err: unknown) => alert(err instanceof Error ? err.message : 'Failed to update service status')); }}
                                                        className={`text-[10px] uppercase tracking-tighter font-black px-2 py-1 rounded-md border transition-colors ${s.isActive ? 'bg-green-50 text-green-700 border-green-200' : 'bg-gray-50 text-gray-400 border-gray-200'}`}
                                                    >
                                                        {s.isActive ? 'Active' : 'Hidden'}
                                                    </button>
                                                    <button
                                                        onClick={() => { adminToggleServicePopular(token(), s._id).then(load).catch((err: unknown) => alert(err instanceof Error ? err.message : 'Failed to update service popularity')); }}
                                                        className={`text-[10px] uppercase tracking-tighter font-black px-2 py-1 rounded-md border transition-colors ${s.isPopular ? 'bg-orange-50 text-orange-700 border-orange-200' : 'bg-gray-50 text-gray-400 border-gray-200'}`}
                                                    >
                                                        {s.isPopular ? 'Popular â­' : 'Regular'}
                                                    </button>
                                                </td>
                                                <td className="px-6 py-4 text-gray-700 font-medium">
                                                    {s.price || <span className="text-gray-400 italic">Not set</span>}
                                                </td>
                                                <td className="px-6 py-4 text-right space-x-2">
                                                    <button onClick={() => startEdit(s)} className="text-blue-600 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg font-bold transition-colors">
                                                        Edit
                                                    </button>
                                                    <button onClick={() => {
                                                        if (!confirm(`Delete ${s.title}?`)) return;
                                                        adminDeleteService(token(), s._id)
                                                            .then(load)
                                                            .catch((err: unknown) => alert(err instanceof Error ? err.message : 'Failed to delete service'));
                                                    }} className="text-red-600 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg font-bold transition-colors">
                                                        Delete
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

