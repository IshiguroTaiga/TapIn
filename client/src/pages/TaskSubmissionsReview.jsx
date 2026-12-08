import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { createSocket } from '../services/socket';
import {
  CheckSquare,
  CheckCircle,
  XCircle,
  Clock,
  Search,
  RefreshCw,
  Eye,
  X,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';

const getPhotoUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const baseUrl = import.meta.env.VITE_API_URL ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '').replace(/\/+$/, '') : '';
  return `${baseUrl}${url}`;
};

export default function TaskSubmissionsReview() {
  const [submissions, setSubmissions] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);

  // Modals
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState(null);
  const [rejectModalData, setRejectModalData] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const fetchEvents = async () => {
    try {
      const res = await axios.get('/api/events');
      setEvents(res.data || []);
    } catch (err) {
      console.error('Failed to fetch events:', err);
    }
  };

  const fetchSubmissions = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const params = {};
      if (selectedEventId !== 'all') params.event_id = selectedEventId;
      if (statusFilter !== 'all') params.status = statusFilter;
      if (searchTerm.trim()) params.search = searchTerm.trim();

      const res = await axios.get('/api/checkpoints/submissions', { params });
      setSubmissions(res.data.submissions || []);
      setStats(res.data.stats || { total: 0, pending: 0, approved: 0, rejected: 0 });
    } catch (err) {
      console.error('Failed to fetch task submissions:', err);
      setFetchError(err.response?.data?.error || err.message || 'Failed to load task submissions from server');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
    fetchSubmissions();

    const socket = createSocket();
    socket.on('task_submission_updated', () => fetchSubmissions());
    socket.on('task_submission_approved', () => fetchSubmissions());
    socket.on('task_submission_rejected', () => fetchSubmissions());
    socket.on('task_submissions_bulk_approved', () => fetchSubmissions());

    return () => {
      socket.disconnect();
    };
  }, [selectedEventId, statusFilter]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchSubmissions();
  };

  const handleApprove = async (id, studentName) => {
    setActionLoading(id);
    try {
      await axios.post(`/api/checkpoints/submissions/${id}/approve`, {
        notes: 'Approved by administrator'
      });
      fetchSubmissions();
    } catch (err) {
      alert('Failed to approve task: ' + (err.response?.data?.error || err.message));
    } finally {
      setActionLoading(null);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectModalData) return;

    setActionLoading(rejectModalData.id);
    try {
      await axios.post(`/api/checkpoints/submissions/${rejectModalData.id}/reject`, {
        reason: rejectReason.trim() || 'Submission rejected by administrator. Please re-submit valid task verification.'
      });
      setRejectModalData(null);
      setRejectReason('');
      fetchSubmissions();
    } catch (err) {
      alert('Failed to reject task: ' + (err.response?.data?.error || err.message));
    } finally {
      setActionLoading(null);
    }
  };

  const handleBulkApprovePending = async () => {
    const pendingIds = submissions.filter(s => s.status === 'submitted').map(s => s.id);
    if (pendingIds.length === 0) return;

    if (!window.confirm(`Are you sure you want to approve all ${pendingIds.length} pending task submissions?`)) {
      return;
    }

    setLoading(true);
    try {
      await axios.post('/api/checkpoints/submissions/bulk-approve', {
        submission_ids: pendingIds,
        notes: 'Bulk approved by administrator'
      });
      fetchSubmissions();
    } catch (err) {
      alert('Failed to bulk approve: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 py-4">
      {/* Top Header & Metrics Bar */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2.5">
            <CheckSquare className="w-7 h-7 text-brand-700" />
            <span>Checkpoint Task Submissions Review</span>
          </h1>
          <p className="text-xs text-gray-600 mt-1">
            Review, verify, and approve physical student station submissions (photo EXIF analytics & text answers).
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchSubmissions}
            className="px-3.5 py-2 rounded-xl bg-gray-50 hover:bg-gray-100 border border-gray-300 text-gray-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          {stats.pending > 0 && (
            <button
              type="button"
              onClick={handleBulkApprovePending}
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-emerald-600/15 cursor-pointer transition-all"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Approve All Pending ({stats.pending})</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="glass-card rounded-2xl p-4 border border-gray-200 space-y-1">
          <span className="text-[11px] font-semibold text-gray-600 uppercase tracking-wider block">Total Submissions</span>
          <div className="text-2xl font-black text-gray-900 font-mono">{stats.total}</div>
        </div>

        <div className="glass-card rounded-2xl p-4 border border-amber-500/30 bg-amber-500/5 space-y-1">
          <span className="text-[11px] font-semibold text-amber-700 uppercase tracking-wider block flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
            Pending Approval
          </span>
          <div className="text-2xl font-black text-amber-700 font-mono">{stats.pending}</div>
        </div>

        <div className="glass-card rounded-2xl p-4 border border-emerald-500/30 bg-emerald-500/5 space-y-1">
          <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider block">Approved & Verified</span>
          <div className="text-2xl font-black text-emerald-700 font-mono">{stats.approved}</div>
        </div>

        <div className="glass-card rounded-2xl p-4 border border-rose-500/30 bg-rose-500/5 space-y-1">
          <span className="text-[11px] font-semibold text-rose-700 uppercase tracking-wider block">Rejected Submissions</span>
          <div className="text-2xl font-black text-rose-700 font-mono">{stats.rejected}</div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="glass-card rounded-2xl p-4 border border-gray-200 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-gray-50 border border-gray-200 text-xs font-semibold">
          {[
            { id: 'all', label: 'All Submissions', count: stats.total },
            { id: 'submitted', label: 'Pending Approval', count: stats.pending, badgeColor: 'bg-amber-500/20 text-amber-700' },
            { id: 'verified', label: 'Approved', count: stats.approved, badgeColor: 'bg-emerald-500/20 text-emerald-700' },
            { id: 'rejected', label: 'Rejected', count: stats.rejected, badgeColor: 'bg-rose-500/20 text-rose-700' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
                statusFilter === tab.id
                  ? 'bg-brand-600 text-white font-bold shadow'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <span>{tab.label}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${tab.badgeColor || 'bg-gray-100 text-gray-700'}`}>
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2.5 flex-1 min-w-[280px] justify-end">
          <select
            value={selectedEventId}
            onChange={(e) => setSelectedEventId(e.target.value)}
            className="px-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-gray-900 text-xs font-semibold focus:outline-none focus:border-brand-500 cursor-pointer"
          >
            <option value="all">All University Events</option>
            {events.map(ev => (
              <option key={ev.id} value={ev.id}>{ev.name}</option>
            ))}
          </select>

          <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-gray-600 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search Student ID, Name, Station..."
              className="w-full pl-8 pr-3 py-2 rounded-xl bg-gray-50 border border-gray-200 text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:border-brand-500"
            />
          </form>
        </div>
      </div>

      {/* Fetch Error Banner */}
      {fetchError && (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-700 text-xs flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-rose-700 shrink-0" />
            <div>
              <strong className="block text-gray-900 font-semibold">Failed to load task submissions</strong>
              <span>{fetchError}</span>
            </div>
          </div>
          <button
            onClick={fetchSubmissions}
            className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Submissions Grid */}
      {loading ? (
        <div className="glass-card rounded-2xl p-12 text-center text-gray-600 text-sm animate-pulse space-y-2">
          <RefreshCw className="w-6 h-6 animate-spin mx-auto text-brand-700" />
          <span>Loading task submissions...</span>
        </div>
      ) : submissions.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center border border-gray-200 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-gray-50 border border-gray-200 text-gray-500 mx-auto flex items-center justify-center">
            <CheckSquare className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-gray-900">No Task Submissions Found</h3>
            <p className="text-xs text-gray-600 mt-1 max-w-md mx-auto">
              {statusFilter === 'submitted'
                ? 'Great news! All submitted checkpoint tasks have been reviewed and approved.'
                : 'No student checkpoint task assignments match your selected event and search filters.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {submissions.map((sub) => {
            const isPending = sub.status === 'submitted';
            const isVerified = sub.status === 'verified';
            const isRejected = sub.status === 'rejected';

            return (
              <div
                key={sub.id}
                className={`glass-card rounded-2xl p-4 sm:p-5 border transition-all flex flex-col justify-between space-y-4 ${
                  isPending
                    ? 'border-amber-500/40 bg-amber-50 shadow-lg shadow-amber-500/15'
                    : isVerified
                    ? 'border-emerald-500/30 bg-emerald-50'
                    : 'border-rose-500/30 bg-rose-50'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-brand-700 block">{sub.student_id}</span>
                      <h3 className="text-sm font-bold text-gray-900 leading-snug">{sub.student_name}</h3>
                      <p className="text-[11px] text-gray-600">
                        {sub.student_course} • Yr {sub.student_year}-{sub.student_section || 'A'}
                      </p>
                    </div>

                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 flex items-center gap-1 ${
                      isPending
                        ? 'bg-amber-500/20 text-amber-700 border-amber-500/40 animate-pulse'
                        : isVerified
                        ? 'bg-emerald-500/20 text-emerald-700 border-emerald-500/40'
                        : 'bg-rose-500/20 text-rose-700 border-rose-500/40'
                    }`}>
                      {isPending && <Clock className="w-3 h-3" />}
                      {isVerified && <CheckCircle className="w-3 h-3" />}
                      {isRejected && <XCircle className="w-3 h-3" />}
                      <span>{isPending ? 'Pending Approval' : isVerified ? 'Verified' : 'Rejected'}</span>
                    </span>
                  </div>

                  <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-200 space-y-1 text-xs">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-gray-600 font-medium">Station #{sub.checkpoint_order}:</span>
                      <strong className="text-cyan-700 font-semibold">{sub.checkpoint_name}</strong>
                    </div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-gray-600 font-medium">Assigned Task:</span>
                      <strong className="text-gray-900 font-semibold">{sub.task_title}</strong>
                    </div>
                    <div className="text-[10px] text-gray-600 truncate">{sub.event_name}</div>
                  </div>

                  {sub.photo_url ? (
                    <div className="space-y-2">
                      <div className="relative rounded-xl overflow-hidden border border-gray-300 bg-gray-100 aspect-video group">
                        <img
                          src={getPhotoUrl(sub.photo_url)}
                          alt="Student Task Submission"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        <button
                          type="button"
                          onClick={() => setPreviewPhotoUrl(getPhotoUrl(sub.photo_url))}
                          className="absolute inset-0 bg-gray-100 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-xs text-gray-900 font-bold cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                          <span>View Full Photo</span>
                        </button>
                      </div>

                      <div className="p-2 rounded-xl bg-gray-50 border border-gray-200 text-[10px] space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-gray-600">EXIF Camera GPS:</span>
                          <span className={sub.exif_metadata?.gpsExtracted ? 'text-emerald-700 font-bold' : 'text-gray-600'}>
                            {sub.exif_metadata?.gpsExtracted ? '✔ GPS Embedded' : 'No GPS Metadata'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-gray-600">Anti-Collusion dHash:</span>
                          <span className={sub.flag_duplicate ? 'text-rose-700 font-bold' : 'text-emerald-700 font-bold'}>
                            {sub.flag_duplicate ? `🚨 Duplicate Flagged` : '✔ Unique Image'}
                          </span>
                        </div>
                        {sub.duplicate_reason && (
                          <p className="text-[10px] text-rose-700/90 pt-0.5 border-t border-gray-200">
                            {sub.duplicate_reason}
                          </p>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="p-3 rounded-xl bg-gray-50 border border-gray-200 space-y-1 text-xs">
                      <span className="text-[10px] font-bold text-gray-600 uppercase tracking-wider block">Submitted Text Answer:</span>
                      <p className="text-gray-800 font-mono text-[11px] bg-gray-100 p-2 rounded-lg border border-gray-200 whitespace-pre-wrap">
                        {sub.submission_data || 'No text answer provided.'}
                      </p>
                    </div>
                  )}

                  {sub.admin_notes && (
                    <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-[11px] space-y-0.5">
                      <span className="text-[10px] font-bold text-gray-600 uppercase">Admin Note:</span>
                      <p className="text-gray-700">{sub.admin_notes}</p>
                      <span className="text-[9px] text-gray-600 block">
                        Reviewed by {sub.reviewed_by || 'Admin'} • {sub.reviewed_at ? new Date(sub.reviewed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-gray-200 flex items-center gap-2">
                  {isPending ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleApprove(sub.id, sub.student_name)}
                        disabled={actionLoading === sub.id}
                        className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-600/15 cursor-pointer transition-all"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>{actionLoading === sub.id ? 'Approving...' : 'Approve'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setRejectModalData(sub);
                          setRejectReason('');
                        }}
                        disabled={actionLoading === sub.id}
                        className="py-2 px-3 rounded-xl bg-gray-50 hover:bg-rose-50 border border-gray-300 hover:border-rose-500/40 text-rose-700 font-bold text-xs flex items-center justify-center gap-1 cursor-pointer transition-all"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </>
                  ) : isVerified ? (
                    <div className="w-full flex items-center justify-between text-xs">
                      <span className="text-emerald-700 font-bold flex items-center gap-1">
                        <CheckCircle className="w-4 h-4" /> Approved & Completed
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setRejectModalData(sub);
                          setRejectReason('');
                        }}
                        className="text-[11px] text-gray-600 hover:text-rose-700 underline cursor-pointer"
                      >
                        Revoke / Reject
                      </button>
                    </div>
                  ) : (
                    <div className="w-full flex items-center justify-between text-xs">
                      <span className="text-rose-700 font-bold flex items-center gap-1">
                        <XCircle className="w-4 h-4" /> Rejected
                      </span>
                      <button
                        type="button"
                        onClick={() => handleApprove(sub.id, sub.student_name)}
                        className="text-[11px] text-emerald-700 hover:underline font-bold cursor-pointer"
                      >
                        Re-Approve
                      </button>
                    </div>
                  )}
                </div>

              </div>
            );
          })}
        </div>
      )}

      {/* Lightbox Photo Preview Modal */}
      {previewPhotoUrl && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-md flex items-center justify-center p-4">
          <div className="relative max-w-3xl w-full glass-card rounded-2xl p-4 border border-gray-300 space-y-3 animate-in fade-in zoom-in-95">
            <button
              onClick={() => setPreviewPhotoUrl(null)}
              className="absolute top-3 right-3 text-gray-600 hover:text-gray-900 p-1 rounded-lg bg-gray-50 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-sm font-bold text-gray-900">Full Photo Submission Preview</h3>
            <div className="rounded-xl overflow-hidden max-h-[75vh] flex items-center justify-center bg-black">
              <img src={previewPhotoUrl} alt="High resolution preview" className="max-h-[75vh] w-auto object-contain" />
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectModalData && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-md flex items-center justify-center p-4">
          <div className="glass-card max-w-md w-full rounded-2xl p-6 border border-rose-500/40 space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-gray-900 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-700" />
                <span>Reject Task Submission</span>
              </h3>
              <button
                onClick={() => setRejectModalData(null)}
                className="text-gray-600 hover:text-gray-900 p-1 rounded-lg bg-gray-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-gray-700">
              Rejecting submission for <strong>{rejectModalData.student_name}</strong> ({rejectModalData.student_id}). This will prompt the student to re-submit in their HUD.
            </p>

            <form onSubmit={handleRejectSubmit} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-gray-700 block mb-1">Rejection Reason / Feedback</label>
                <textarea
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  placeholder="e.g. Photo blurry / unreadable, duplicate photo detected, wrong station landmark..."
                  rows={3}
                  className="w-full p-3 rounded-xl bg-gray-50 border border-gray-300 text-xs text-gray-900 placeholder-gray-400 focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRejectModalData(null)}
                  className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={actionLoading === rejectModalData.id}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shadow-lg shadow-rose-600/15 cursor-pointer"
                >
                  {actionLoading === rejectModalData.id ? 'Rejecting...' : 'Confirm Rejection'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
