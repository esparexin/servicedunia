'use client';
import { useEffect, useState } from 'react';
import { adminGetRequests, adminUpdateRequestStatus, adminDeleteRequest, ServiceRequest } from '@/lib/api';

const STATUSES = ['all', 'pending', 'assigned', 'in_progress', 'completed', 'cancelled'];
const STATUS_LABELS: Record<string, string> = { pending: '⏳ Pending', assigned: '📌 Assigned', in_progress: '🔧 In Progress', completed: '✅ Completed', cancelled: '❌ Cancelled' };
const STATUS_COLORS: Record<string, string> = {
    pending: 'bg-orange-100 text-orange-800 border-orange-200',
    assigned: 'bg-blue-100 text-blue-800 border-blue-200',
    in_progress: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    completed: 'bg-green-100 text-green-800 border-green-200',
    cancelled: 'bg-red-100 text-red-800 border-red-200'
};

export default function AdminInquiriesPage() {
    const [requests, setRequests] = useState<ServiceRequest[]>([]);
    const [stats, setStats] = useState<Record<string, number>>({});
    const [filter, setFilter] = useState('all');
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');

    const load = async (status: string) => {
        const token = localStorage.getItem('adminToken') || '';
        if (!token) {
            setLoadError('Admin session is missing. Please login again.');
            setLoading(false);
            return;
        }

        setLoading(true);
        setLoadError('');
        try {
            const res = await adminGetRequests(token, status === 'all' ? undefined : status);
            const data = (res as any).data;
            const bookings = data.bookings || [];
            setRequests(bookings);

            // Dynamically calculate stats for the overview since backend might not send it
            const counts: any = {
                total: data.pagination?.total || bookings.length,
                pending: 0,
                in_progress: 0,
                completed: 0
            };

            // If we are showing "all", we can count from the list
            // But usually we want global counts. For now let's use the pagination total for "total"
            // and assume the user wants to see counts of what's currently filtered or simple mock
            bookings.forEach((b: any) => {
                if (counts[b.status] !== undefined) counts[b.status]++;
            });

            setStats(counts);
        } catch (err: unknown) {
            setRequests([]);
            setStats({});
            setLoadError(err instanceof Error ? err.message : 'Failed to load inquiries');
        }
        setLoading(false);
    };

    useEffect(() => { load(filter); }, [filter]);

    const updateStatus = async (id: string, status: string) => {
        const token = localStorage.getItem('adminToken') || '';
        if (!confirm(`Change request status to ${status}?`)) return;
        try {
            await adminUpdateRequestStatus(token, id, status);
            load(filter);
        } catch (err: unknown) {
            alert(err instanceof Error ? err.message : 'Failed to update status');
        }
    };

    const handleDelete = async (id: string) => {
        const token = localStorage.getItem('adminToken') || '';
        if (!confirm('Are you sure you want to delete this spam inquiry?')) return;
        try {
            await adminDeleteRequest(token, id);
            load(filter);
        } catch (err: unknown) {
            alert(err instanceof Error ? err.message : 'Failed to delete inquiry');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-extrabold text-blue-900 mb-1">Inquiry Management</h1>
                    <p className="text-gray-500 text-sm font-medium">View and manage customer service requests.</p>
                </div>
            </div>

            {loadError && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm font-semibold">
                    {loadError}
                </div>
            )}

            {/* Stats Overview */}
            <div className="flex flex-wrap gap-3">
                {['total', 'pending', 'in_progress', 'completed'].map(k => (
                    <div key={k} className="bg-white border border-blue-100 shadow-sm rounded-xl px-4 py-3 flex items-center gap-3 min-w-[140px]">
                        <div>
                            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">{k.replace('_', ' ')}</p>
                            <p className="text-2xl font-extrabold text-blue-900">{stats[k] ?? 0}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-2 p-1 bg-white border border-blue-100 rounded-xl inline-flex shadow-sm">
                {STATUSES.map(s => (
                    <button key={s} onClick={() => setFilter(s)}
                        className={`px-4 py-2 rounded-lg text-sm font-bold transition-all capitalize ${filter === s ? 'bg-orange-500 text-white shadow-md' : 'text-gray-500 hover:text-blue-900 hover:bg-blue-50'}`}>
                        {s.replace('_', ' ')}
                    </button>
                ))}
            </div>

            {/* List */}
            {loading ? (
                <div className="h-40 flex items-center justify-center bg-white border border-blue-100 rounded-2xl">
                    <p className="text-blue-600 font-bold animate-pulse">Loading inquiries...</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {requests.length === 0 && (
                        <div className="py-12 text-center bg-white border border-blue-100 rounded-2xl">
                            <span className="text-4xl block mb-2">📭</span>
                            <p className="text-gray-500 font-medium">No inquiries found for this filter.</p>
                        </div>
                    )}
                    {requests.map(r => (
                        <div key={r._id} className="bg-white border border-blue-100 shadow-sm rounded-2xl p-5 flex flex-col md:flex-row md:items-center gap-5 hover:border-blue-300 transition-colors group">
                            <div className="flex-1">
                                <div className="flex items-center gap-3 mb-2">
                                    <span className="font-extrabold text-blue-900 text-lg">{r.customerName}</span>
                                    <span className={`text-xs font-bold px-3 py-1 rounded-full border ${STATUS_COLORS[r.status] || 'bg-gray-100 text-gray-800'}`}>
                                        {STATUS_LABELS[r.status] || r.status}
                                    </span>
                                </div>
                                <div className="flex flex-col sm:flex-row gap-2 sm:gap-6 text-sm text-gray-600 mb-2 font-medium">
                                    <span className="flex items-center gap-1">📞 <a href={`tel:${r.phone}`} className="hover:text-blue-600 hover:underline">{r.phone}</a></span>
                                    <span className="flex items-center gap-1">📅 {new Date(r.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                                </div>
                                {r.message && (
                                    <div className="bg-blue-50/50 p-3 rounded-xl border border-blue-50">
                                        <p className="text-sm text-gray-700 italic">"{r.message}"</p>
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-col sm:flex-row gap-3">
                                <select
                                    value={r.status}
                                    onChange={e => updateStatus(r._id, e.target.value)}
                                    className="bg-white border-2 border-blue-100 rounded-xl px-4 py-2 font-bold text-blue-900 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-shadow cursor-pointer"
                                >
                                    <option value="" disabled>Change Status</option>
                                    {STATUSES.filter(s => s !== 'all').map(s => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
                                </select>
                                <button
                                    onClick={() => handleDelete(r._id)}
                                    className="px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 font-bold rounded-xl transition-colors border border-red-100"
                                    title="Delete Spam Inquiry"
                                >
                                    🗑️ Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
