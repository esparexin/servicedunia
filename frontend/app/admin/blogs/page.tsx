'use client';
import { useEffect, useState, useRef } from 'react';
import { adminGetBlogs, adminCreateBlog, adminUpdateBlog, adminDeleteBlog, adminUploadFile, Blog } from '@/lib/api';

export default function AdminBlogPage() {
    const [blogs, setBlogs] = useState<Blog[]>([]);
    const [form, setForm] = useState({ title: '', content: '', excerpt: '', seoTitle: '', seoDescription: '', author: 'ServiceDunia Team', image: '', isPublished: true });
    const [editId, setEditId] = useState<string | null>(null);
    const [showForm, setShowForm] = useState(false);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [uploading, setUploading] = useState(false);
    const [loadError, setLoadError] = useState('');

    const fileInputRef = useRef<HTMLInputElement>(null);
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
            setBlogs((await adminGetBlogs(authToken)).data);
        } catch (err: unknown) {
            setBlogs([]);
            setLoadError(err instanceof Error ? err.message : 'Failed to load blog posts');
        }
        setLoading(false);
    };

    useEffect(() => { load(); }, []);

    const resetForm = () => {
        setForm({ title: '', content: '', excerpt: '', seoTitle: '', seoDescription: '', author: 'ServiceDunia Team', image: '', isPublished: true });
        setEditId(null);
        setShowForm(false);
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        try {
            const res = await adminUploadFile(token(), file, '/admin/blog/upload');
            if (res.success && res.data.url) {
                setForm(f => ({ ...f, image: res.data.url }));
            }
        } catch (err: unknown) {
            alert(err instanceof Error ? err.message : 'File upload failed');
        } finally {
            setUploading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            if (editId) await adminUpdateBlog(token(), editId, form);
            else await adminCreateBlog(token(), form);
            resetForm();
            load();
        } catch (err: unknown) {
            alert(err instanceof Error ? err.message : 'Failed to save blog post');
        }
    };

    const startEdit = (b: Blog) => {
        setForm({
            title: b.title, content: b.content, excerpt: b.excerpt || '',
            seoTitle: b.seoTitle || '', seoDescription: b.seoDescription || '',
            author: b.author || 'ServiceDunia Team', image: b.image || '',
            isPublished: b.isPublished ?? true
        });
        setEditId(b._id);
        setShowForm(true);
    };

    // Filter blogs
    const filteredBlogs = blogs.filter(b => b.title.toLowerCase().includes(searchTerm.toLowerCase()));
    const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-extrabold text-blue-900 mb-1">Manage Blog</h1>
                    <p className="text-gray-500 text-sm font-medium">Publish SEO-optimized articles and guides.</p>
                </div>
                <button onClick={() => { resetForm(); setShowForm(v => !v); }} className="bg-orange-500 hover:bg-orange-600 text-white px-5 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all">
                    {showForm ? 'Cancel' : '+ New Post'}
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
                    <span className="pl-3 text-gray-400">🔍</span>
                    <input
                        type="text"
                        placeholder="Search posts..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-transparent border-none px-3 py-2 text-sm focus:outline-none focus:ring-0 text-gray-800"
                    />
                </div>
            )}

            {showForm && (
                <form onSubmit={handleSubmit} className="bg-white border border-blue-100 shadow-sm rounded-2xl p-6 space-y-5 animate-in fade-in slide-in-from-top-4 duration-300">
                    <h2 className="text-lg font-bold text-blue-900 border-b border-gray-100 pb-2">{editId ? 'Edit Post' : 'Create New Post'}</h2>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        {/* Main Content Area */}
                        <div className="col-span-1 lg:col-span-2 space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">Post Title *</label>
                                <input required placeholder="Five warning signs your laptop is dying" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 text-sm focus:outline-none focus:border-blue-500" />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">Excerpt (Short summary)</label>
                                <textarea placeholder="A brief summary shown on the blog index..." value={form.excerpt} onChange={e => setForm(f => ({ ...f, excerpt: e.target.value }))}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 text-sm focus:outline-none focus:border-blue-500 h-20 resize-none" />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">Full Content (Markdown/HTML supported) *</label>
                                <textarea required rows={12} placeholder="Write your post content here..." value={form.content} onChange={e => setForm(f => ({ ...f, content: e.target.value }))}
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2.5 text-gray-900 text-sm focus:outline-none focus:border-blue-500 resize-y font-mono" />
                            </div>
                        </div>

                        {/* Sidebar Configuration */}
                        <div className="space-y-4">
                            <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 shadow-sm">
                                <h3 className="text-xs font-bold text-blue-900 mb-3 uppercase tracking-wider">Publish Options</h3>
                                <label className="flex items-center gap-2 mb-4 cursor-pointer">
                                    <input type="checkbox" checked={form.isPublished} onChange={e => setForm(f => ({ ...f, isPublished: e.target.checked }))} className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500" />
                                    <span className="text-sm font-semibold text-gray-700">Publish immediately</span>
                                </label>

                                <label className="block text-xs font-bold text-gray-700 mb-1">Author Name</label>
                                <input required placeholder="ServiceDunia Team" value={form.author} onChange={e => setForm(f => ({ ...f, author: e.target.value }))}
                                    className="w-full bg-white border border-gray-300 rounded-lg px-3 py-2 text-gray-900 text-sm focus:outline-none focus:border-blue-500" />
                            </div>

                            <div className="bg-gray-50 p-4 rounded-xl border border-gray-200 shadow-sm">
                                <h3 className="text-xs font-bold text-blue-900 mb-3 uppercase tracking-wider">Feature Image</h3>
                                {form.image && (
                                    <div className="mb-3 rounded-lg overflow-hidden border border-gray-200 w-full h-32 relative">
                                        <img src={`${API_BASE_URL}${form.image}`} alt="Feature" className="object-cover w-full h-full" />
                                        <button type="button" onClick={() => setForm(f => ({ ...f, image: '' }))} className="absolute top-1 right-1 bg-white/80 p-1 rounded text-red-600 font-bold text-xs hover:bg-white transition-colors">✕</button>
                                    </div>
                                )}
                                <input type="file" accept="image/*" className="hidden" ref={fileInputRef} onChange={handleImageUpload} />
                                <button type="button" onClick={() => fileInputRef.current?.click()} disabled={uploading} className="w-full bg-white border border-blue-200 text-blue-700 hover:bg-blue-50 px-4 py-2.5 rounded-lg text-sm font-bold transition-colors">
                                    {uploading ? 'Uploading...' : form.image ? 'Change Image' : 'Upload Image'}
                                </button>
                            </div>

                            <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-50 shadow-sm">
                                <h3 className="text-xs font-bold text-blue-900 mb-3 uppercase tracking-wider">SEO Configuration</h3>
                                <div className="space-y-3">
                                    <div>
                                        <label className="block text-[11px] font-bold text-gray-700 mb-1">SEO Title</label>
                                        <input placeholder="Title for Search Engines" value={form.seoTitle} onChange={e => setForm(f => ({ ...f, seoTitle: e.target.value }))}
                                            className="w-full bg-white border border-blue-100 rounded-lg px-3 py-2 text-gray-900 text-sm focus:outline-none focus:border-blue-500" maxLength={70} />
                                    </div>
                                    <div>
                                        <label className="block text-[11px] font-bold text-gray-700 mb-1">SEO Description</label>
                                        <textarea placeholder="Meta description for search results" value={form.seoDescription} onChange={e => setForm(f => ({ ...f, seoDescription: e.target.value }))}
                                            className="w-full bg-white border border-blue-100 rounded-lg px-3 py-2 text-gray-900 text-sm focus:outline-none focus:border-blue-500 h-20 resize-none" maxLength={160} />
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-3 pt-4 border-t border-gray-100">
                        <button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-2.5 rounded-xl font-bold text-sm shadow-md transition-all">
                            {editId ? 'Update Post' : 'Publish Post'}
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
                    <p className="text-blue-600 font-bold animate-pulse">Loading blog posts...</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {filteredBlogs.length === 0 && <p className="col-span-full text-center text-gray-500 py-10">No blog posts found.</p>}
                    {filteredBlogs.map(b => (
                        <div key={b._id} className="bg-white border border-blue-100 shadow-sm rounded-2xl p-5 flex flex-col sm:flex-row gap-5 hover:border-blue-300 transition-colors group">
                            {b.image && (
                                <div className="w-full sm:w-32 h-32 rounded-xl overflow-hidden flex-shrink-0 bg-gray-100">
                                    <img src={`${API_BASE_URL}${b.image}`} alt={b.title} className="w-full h-full object-cover" />
                                </div>
                            )}
                            <div className="flex-1 min-w-0 flex flex-col">
                                <div className="flex items-start justify-between gap-2 mb-1">
                                    <h3 className="font-extrabold text-blue-900 text-lg line-clamp-1" title={b.title}>{b.title}</h3>
                                    <span className={`flex-shrink-0 text-[10px] font-bold px-2 py-0.5 rounded-full ${b.isPublished ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
                                        {b.isPublished ? 'PUBLISHED' : 'DRAFT'}
                                    </span>
                                </div>
                                <p className="text-gray-500 text-sm line-clamp-2 mb-2">{b.excerpt || b.content.substring(0, 100).replace(/<[^>]+>/g, '') + '...'}</p>
                                <p className="text-xs text-blue-600 font-semibold mb-3">By {b.author || 'Author'} · {new Date(b.createdAt).toLocaleDateString('en-IN')}</p>

                                <div className="flex items-center gap-2 mt-auto">
                                    <button onClick={() => startEdit(b)} className="bg-blue-50 hover:bg-blue-100 text-blue-700 px-4 py-1.5 rounded-lg text-sm font-bold transition-colors">Edit</button>
                                    <button onClick={() => {
                                        if (!confirm(`Delete post "${b.title}"?`)) return;
                                        adminDeleteBlog(token(), b._id)
                                            .then(load)
                                            .catch((err: unknown) => alert(err instanceof Error ? err.message : 'Failed to delete post'));
                                    }} className="bg-red-50 hover:bg-red-100 text-red-600 px-4 py-1.5 rounded-lg text-sm font-bold transition-colors">Delete</button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
