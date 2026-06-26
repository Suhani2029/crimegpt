import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { 
  Search, Plus, Eye, Calendar, User, FileText, 
  ChevronRight, RefreshCw
} from 'lucide-react';

interface Case {
  id: number;
  case_number: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  crime_type: string;
  incident_date: string;
  investigator_name: string;
  created_at: string;
}

interface CasesListProps {
  onNavigate: (page: string) => void;
}

const CRIME_TYPES = ['Theft', 'Assault', 'Homicide', 'Fraud', 'Cybercrime', 'Narcotics', 'Other'];
const STATUSES = ['Open', 'Under Investigation', 'Closed'];
const PRIORITIES = ['Low', 'Medium', 'High'];

const CasesList: React.FC<CasesListProps> = ({ onNavigate }) => {
  const [cases, setCases] = useState<Case[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Search & Filter state
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterCrimeType, setFilterCrimeType] = useState('');
  
  // Create case modal state
  const [showModal, setShowModal] = useState(false);
  const [newCase, setNewCase] = useState({
    title: '',
    description: '',
    status: 'Open',
    priority: 'Medium',
    crime_type: 'Theft',
    incident_date: new Date().toISOString().slice(0, 16) // datetime-local format
  });
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');

  const fetchCases = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      if (filterStatus) params.append('status', filterStatus);
      if (filterPriority) params.append('priority', filterPriority);
      if (filterCrimeType) params.append('crime_type', filterCrimeType);
      
      const res = await api.get(`/cases/?${params.toString()}`);
      setCases(res.data);
    } catch (err: any) {
      setError('Failed to load registered cases.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCases();
  }, [filterStatus, filterPriority, filterCrimeType]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchCases();
  };

  const handleCreateCase = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setCreating(true);

    try {
      // Format incident date to ISO string
      const payload = {
        ...newCase,
        incident_date: new Date(newCase.incident_date).toISOString()
      };
      const res = await api.post('/cases/', payload);
      setCases([res.data, ...cases]);
      setShowModal(false);
      // Reset form
      setNewCase({
        title: '',
        description: '',
        status: 'Open',
        priority: 'Medium',
        crime_type: 'Theft',
        incident_date: new Date().toISOString().slice(0, 16)
      });
      // Navigate to details of the newly created case
      onNavigate(`case-details-${res.data.id}`);
    } catch (err: any) {
      setFormError(err.response?.data?.detail || 'Failed to register the case. Please verify inputs.');
    } finally {
      setCreating(false);
    }
  };

  const getPriorityBadgeClass = (p: string) => {
    switch (p) {
      case 'High': return 'bg-red-500/10 text-red-400 border-red-500/20 glow-red';
      case 'Medium': return 'bg-amber-500/10 text-amber-400 border-amber-500/20 glow-amber';
      case 'Low': return 'bg-blue-500/10 text-blue-400 border-blue-500/20 glow-blue';
      default: return 'bg-gray-500/10 text-gray-400 border-gray-500/20';
    }
  };

  const getStatusBadgeClass = (s: string) => {
    switch (s) {
      case 'Open': return 'bg-amber-500/10 text-amber-400 border-amber-500/25';
      case 'Under Investigation': return 'bg-violet-500/10 text-violet-400 border-violet-500/25';
      case 'Closed': return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25';
      default: return 'bg-gray-500/10 text-gray-400 border-gray-500/25';
    }
  };

  const formatListDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md relative">
          <input
            type="text"
            placeholder="Search by case #, title, description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-sm text-white placeholder-muted-foreground transition-all duration-200"
          />
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <button type="submit" className="hidden">Search</button>
        </form>

        {/* Buttons / Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={filterCrimeType}
            onChange={(e) => setFilterCrimeType(e.target.value)}
            className="bg-slate-900 border border-white/10 text-xs text-white rounded-xl px-3 py-2.5 cursor-pointer"
          >
            <option value="">All Categories</option>
            {CRIME_TYPES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-900 border border-white/10 text-xs text-white rounded-xl px-3 py-2.5 cursor-pointer"
          >
            <option value="">All Statuses</option>
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>

          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="bg-slate-900 border border-white/10 text-xs text-white rounded-xl px-3 py-2.5 cursor-pointer"
          >
            <option value="">All Priorities</option>
            {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>

          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl px-4 py-2.5 transition-all duration-200 glow-blue shadow-lg shadow-blue-600/10"
          >
            <Plus className="w-4 h-4" />
            File Complaint / Case
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 text-xs bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl">
          {error}
        </div>
      )}

      {/* Cases List Display */}
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[300px] gap-3">
          <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs text-muted-foreground">Retrieving secure records...</p>
        </div>
      ) : cases.length === 0 ? (
        <div className="glass-panel p-12 text-center rounded-2xl border border-white/5 space-y-3">
          <FileText className="w-10 h-10 text-muted-foreground mx-auto" />
          <h4 className="text-sm font-semibold text-white">No active case logs found</h4>
          <p className="text-xs text-muted-foreground max-w-xs mx-auto">
            Try adjusting your search criteria or register a new case profile to start the investigation.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {cases.map((c) => (
            <div 
              key={c.id} 
              className="glass-panel p-5 rounded-2xl border border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-white/15 transition-all duration-200 hover:scale-[1.005]"
            >
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-bold text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/10">
                    {c.case_number}
                  </span>
                  <span className="text-[10px] text-muted-foreground bg-white/5 border border-white/10 px-2 py-0.5 rounded font-semibold">
                    {c.crime_type}
                  </span>
                  <span className={`text-[10px] font-semibold border px-2 py-0.5 rounded-full ${getPriorityBadgeClass(c.priority)}`}>
                    {c.priority} Priority
                  </span>
                  <span className={`text-[10px] font-semibold border px-2 py-0.5 rounded-full ${getStatusBadgeClass(c.status)}`}>
                    {c.status}
                  </span>
                </div>
                
                <h3 className="text-sm font-bold text-white truncate max-w-xl">{c.title}</h3>
                <p className="text-xs text-muted-foreground line-clamp-2 max-w-2xl leading-relaxed">
                  {c.description}
                </p>

                <div className="flex items-center gap-4 text-[10px] text-muted-foreground pt-1 flex-wrap">
                  <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Incident: {formatListDate(c.incident_date)}</span>
                  <span className="flex items-center gap-1"><User className="w-3.5 h-3.5" /> Investigated by: <span className="text-white font-semibold">{c.investigator_name}</span></span>
                </div>
              </div>

              {/* View Action */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onNavigate(`case-details-${c.id}`)}
                  className="flex items-center gap-1.5 bg-white/5 hover:bg-blue-600 text-white hover:text-white border border-white/10 hover:border-blue-500/30 rounded-xl px-4 py-2 text-xs font-semibold transition-all duration-200"
                >
                  <Eye className="w-3.5 h-3.5" /> View Case File <ChevronRight className="w-3.5 h-3.5 ml-1" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CREATE CASE MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="glass-panel w-full max-w-xl rounded-2xl p-6 border border-white/10 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            {/* Top glow border */}
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
            
            <h3 className="text-lg font-bold text-white mb-4 uppercase tracking-wider">Register New Case (FIR)</h3>

            {formError && (
              <div className="p-3 text-xs bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl mb-4">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreateCase} className="space-y-4">
              {/* Title */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground" htmlFor="case-title">
                  Case Subject / Allegation
                </label>
                <input
                  id="case-title"
                  type="text"
                  placeholder="e.g. Theft of digital server equipment from NIC office"
                  value={newCase.title}
                  onChange={(e) => setNewCase({...newCase, title: e.target.value})}
                  required
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-4 text-sm text-white placeholder-muted-foreground transition-all duration-200"
                />
              </div>

              {/* Crime Type & Priority */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground" htmlFor="case-crime">
                    Crime Category
                  </label>
                  <select
                    id="case-crime"
                    value={newCase.crime_type}
                    onChange={(e) => setNewCase({...newCase, crime_type: e.target.value})}
                    className="w-full bg-slate-900 border border-white/10 rounded-xl py-2.5 px-4 text-sm text-white"
                  >
                    {CRIME_TYPES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground" htmlFor="case-priority">
                    Priority Level
                  </label>
                  <select
                    id="case-priority"
                    value={newCase.priority}
                    onChange={(e) => setNewCase({...newCase, priority: e.target.value})}
                    className="w-full bg-slate-900 border border-white/10 rounded-xl py-2.5 px-4 text-sm text-white"
                  >
                    {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>

              {/* Status & Incident Date */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground" htmlFor="case-status">
                    Initial Investigation Status
                  </label>
                  <select
                    id="case-status"
                    value={newCase.status}
                    onChange={(e) => setNewCase({...newCase, status: e.target.value})}
                    className="w-full bg-slate-900 border border-white/10 rounded-xl py-2.5 px-4 text-sm text-white"
                  >
                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground" htmlFor="case-date">
                    Incident Date/Time
                  </label>
                  <input
                    id="case-date"
                    type="datetime-local"
                    value={newCase.incident_date}
                    onChange={(e) => setNewCase({...newCase, incident_date: e.target.value})}
                    required
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-4 text-sm text-white placeholder-muted-foreground"
                  />
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground" htmlFor="case-desc">
                  Detailed Allegation / Statement
                </label>
                <textarea
                  id="case-desc"
                  rows={4}
                  placeholder="Detail the circumstances, suspects, victims, or assets involved. This information will feed the CrimeGPT legal analyzer."
                  value={newCase.description}
                  onChange={(e) => setNewCase({...newCase, description: e.target.value})}
                  required
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-4 text-sm text-white placeholder-muted-foreground transition-all duration-200 resize-none"
                />
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 border border-white/10 rounded-xl text-xs font-semibold text-muted-foreground hover:text-white transition-all duration-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl px-5 py-2.5 text-xs font-semibold transition-all duration-200 shadow-lg shadow-blue-600/10 disabled:opacity-50"
                >
                  {creating ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Saving FIR Profile...
                    </>
                  ) : (
                    'File Complaint'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CasesList;
