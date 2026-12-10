'use client';
import { useEffect, useState } from 'react';
import { adminGetUsers, adminCreateUser, adminUpdateUser, adminDeleteUser, type Role } from '@/lib/api';

export default function AdminUsersPage() {
    const [users, setUsers] = useState<any[]>([]);
    const [form, setForm] = useState<{ email: string; password: string; role: Role }>({ email: '', password: '', role: 'ADMIN' });
    const [editId, setEditId] = useState<string | null>(null);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [loadError, setLoadError] = useState('');
    const [forbidden, setForbidden] = useState(false);

    const token = () => localStorage.getItem('adminToken') || '';

    const load = async () => {
        const authToken = token();
        if (!authToken) {
            setLoadError('Admin session is missing. Please login again.');
            setLoading(false);
            return;
        }

        setLoadError('');
        setForbidden(false);
        try {
            setUsers((await adminGetUsers(authToken)).data);
        } catch (err: unknown) {
            const e = err as Error & { status?: number };
            setUsers([]);
            setForbidden(e.status === 403);
            setLoadError(e.message || 'Failed to load admin users');
        }
        setLoading(false);
    };

    useEffect(() => { load(); }, []);

    const resetForm = () => { setForm({ email: '', password: '', role: 'ADMIN' }); setEditId(null); setShowForm(false); };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editId) await adminUpdateUser(token(), editId, form);
            else await adminCreateUser(token(), form);
            resetForm();
            load();
        } catch (err: any) {
            alert(err.message || 'Failed to save user');
        }
    };

    const handleDelete = async (id: string, email: string) => {
        if (!confirm(`Remove admin access for "${email}"?`)) return;
        try { await adminDeleteUser(token(), id); load(); } catch (err: unknown) { alert(err instanceof Error ? err.message : 'Failed to delete'); }
    };

    const startEdit = (u: any) => {
        setEditId(u._id);
        setForm({ email: u.email, password: '', role: u.role });
        setShowForm(true);
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-extrabold text-blue-900 mb-1">Admin Management</h1>
                    <p className="text-gray-500 text-sm font-medium">Manage team members with access to this dashboard.</p>
                </div>
                <button onClick={() => { resetForm(); setShowForm(v => !v); }} className="bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all">
                    {showForm ? 'Cancel' : '+ Add Admin'}
                </button>
            </div>

            {loadError && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm font-semibold">
                    {forbidden ? 'Only SUPER_ADMIN can access user management.' : loadError}
                </div>
            )}

            {showForm && (
                <form onSubmit={handleSubmit} className="bg-white border border-blue-100 shadow-sm rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-3 gap-4 animate-in fade-in slide-in-from-top-4 duration-300">
                    <h2 className="col-span-full text-lg font-bold text-blue-900 mb-2">{editId ? 'Edit Admin' : 'Create New Admin'}</h2>

                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-gray-700 mb-1">Email Address</label>
                        <input required type="email" placeholder="staff@servicedunia.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 text-sm focus:outline-none focus:border-blue-500" />
                    </div>
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-gray-700 mb-1">{editId ? 'New Password (Optional)' : 'Password'}</label>
                        <input required={!editId} type="password" placeholder="••••••••" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 text-sm focus:outline-none focus:border-blue-500" />
                    </div>
                    <div className="col-span-1">
                        <label className="block text-xs font-bold text-gray-700 mb-1">Role</label>
                        <select value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as Role }))}
                            className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 text-sm focus:outline-none focus:border-blue-500">
                            <option value="ADMIN">Admin</option>
                            <option value="SUPER_ADMIN">Super Admin</option>
                        </select>
                    </div>

                    <div className="col-span-full flex gap-3 mt-2">
                        <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all">
                            {editId ? 'Update User' : 'Save User'}
                        </button>
                        <button type="button" onClick={resetForm} className="bg-gray-100 text-gray-600 hover:bg-gray-200 px-6 py-2.5 rounded-xl text-sm font-bold transition-colors">
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            {loading ? (
                <div className="h-40 flex items-center justify-center bg-white border border-blue-100 rounded-2xl">
                    <p className="text-blue-600 font-bold animate-pulse">Loading admins...</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {users.map(u => (
                        <div key={u._id} className="bg-white border border-blue-100 shadow-sm rounded-2xl p-6 flex flex-col hover:border-blue-300 transition-colors group">
                            <div className="flex items-center gap-4 mb-4">
                                <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 text-xl font-bold">
                                    {u.email[0].toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                    <p className="font-extrabold text-blue-900 truncate">{u.email}</p>
                                    <div className="flex flex-wrap gap-1.5 mt-1">
                                        <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md ${u.role === 'SUPER_ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                                            {u.role.replace('_', ' ')}
                                        </span>
                                        <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md ${u.isActive !== false ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                            {u.isActive !== false ? 'Active' : 'Inactive'}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 pt-4 border-t border-gray-50 mt-auto">
                                <button onClick={() => startEdit(u)} className="flex-1 bg-blue-50 text-blue-700 hover:bg-blue-100 py-2 rounded-lg text-sm font-bold transition-colors">
                                    Edit
                                </button>
                                <button onClick={() => handleDelete(u._id, u.email)} className="flex-1 bg-red-50 text-red-600 hover:bg-red-100 py-2 rounded-lg text-sm font-bold transition-colors">
                                    Remove
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
