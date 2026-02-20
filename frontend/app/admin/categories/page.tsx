'use client';
import { useEffect, useState } from 'react';
import { adminGetCategories, adminCreateCategory, adminUpdateCategory, adminDeleteCategory, Category } from '@/lib/api';

export default function AdminCategoriesPage() {
    const [categories, setCategories] = useState<Category[]>([]);
    const [form, setForm] = useState({ name: '', description: '', icon: '' });
    const [editId, setEditId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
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
            setCategories((await adminGetCategories(authToken)).data);
        } catch (err: unknown) {
            setCategories([]);
            setLoadError(err instanceof Error ? err.message : 'Failed to load categories');
        }
        setLoading(false);
    };

    useEffect(() => { load(); }, []);

    const resetForm = () => { setForm({ name: '', description: '', icon: '' }); setEditId(null); setShowForm(false); };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editId) await adminUpdateCategory(token(), editId, form);
            else await adminCreateCategory(token(), form);
            resetForm();
            load();
        } catch (err: unknown) {
            alert(err instanceof Error ? err.message : 'Failed to save category');
        }
    };

    const handleDelete = async (id: string, name: string) => {
        if (!confirm(`Delete category "${name}"?`)) return;
        try { await adminDeleteCategory(token(), id); load(); } catch (err: unknown) { alert(err instanceof Error ? err.message : 'Failed to delete'); }
    };

    const startEdit = (c: Category) => {
        setEditId(c._id);
        setForm({ name: c.name, description: c.description, icon: c.icon || '' });
        setShowForm(true);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-extrabold text-blue-900 mb-1">Manage Categories</h1>
                    <p className="text-gray-500 text-sm font-medium">Organize your services into categories.</p>
                </div>
                <button onClick={() => { resetForm(); setShowForm(v => !v); }} className="bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all">
                    {showForm ? 'Cancel' : '+ Add Category'}
                </button>
            </div>

            {loadError && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm font-semibold">
                    {loadError}
                </div>
            )}

            {/* Form */}
            {showForm && (
                <form onSubmit={handleSubmit} className="bg-white border border-blue-100 shadow-sm rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-4 gap-4 animate-in fade-in slide-in-from-top-4 duration-300">
                    <h2 className="col-span-full text-lg font-bold text-blue-900 mb-2">{editId ? 'Edit Category' : 'Create New Category'}</h2>

                    <div className="col-span-1 sm:col-span-2">
                        <label className="block text-xs font-bold text-gray-700 mb-1">Category Name</label>
                        <input required placeholder="e.g. Laptop Repair" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
                    </div>
                    <div className="col-span-1 sm:col-span-2">
                        <label className="block text-xs font-bold text-gray-700 mb-1">Icon (Emoji)</label>
                        <input placeholder="e.g. 💻" value={form.icon} onChange={e => setForm(f => ({ ...f, icon: e.target.value }))}
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
                    </div>
                    <div className="col-span-full">
                        <label className="block text-xs font-bold text-gray-700 mb-1">Description</label>
                        <input placeholder="Brief description of this category" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500" />
                    </div>
                    <div className="col-span-full flex gap-3 mt-2">
                        <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all">
                            {editId ? 'Update Category' : 'Save Category'}
                        </button>
                        <button type="button" onClick={resetForm} className="bg-gray-100 text-gray-600 hover:bg-gray-200 px-6 py-2.5 rounded-xl text-sm font-bold transition-colors">
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            {/* List */}
            {loading ? (
                <div className="h-40 flex items-center justify-center bg-white border border-blue-100 rounded-2xl">
                    <p className="text-blue-600 font-bold animate-pulse">Loading categories...</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {categories.length === 0 && <p className="col-span-full text-center text-gray-500 py-10">No categories found.</p>}
                    {categories.map(c => (
                        <div key={c._id} className="bg-white border border-blue-100 shadow-sm rounded-2xl p-5 flex flex-col gap-4 hover:border-blue-300 transition-colors group">
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-2xl group-hover:bg-blue-100 transition-colors">
                                        {c.icon || '📁'}
                                    </div>
                                    <div>
                                        <p className="font-extrabold text-blue-900">{c.name}</p>
                                        <span className={`text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 rounded-full ${c.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                            {c.isActive ? 'Active' : 'Hidden'}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <p className="text-gray-500 text-sm line-clamp-2 min-h-[40px]">{c.description || 'No description provided.'}</p>

                            <div className="flex items-center gap-2 pt-3 border-t border-gray-100 mt-auto">
                                <button onClick={() => startEdit(c)} className="flex-1 bg-blue-50 text-blue-700 hover:bg-blue-100 py-2 rounded-lg text-sm font-bold transition-colors">
                                    Edit
                                </button>
                                <button onClick={() => handleDelete(c._id, c.name)} className="flex-1 bg-red-50 text-red-600 hover:bg-red-100 py-2 rounded-lg text-sm font-bold transition-colors">
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
