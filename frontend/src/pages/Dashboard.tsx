import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell
} from 'recharts';
import { 
  Briefcase, FolderOpen, CheckCircle, Flame, 
  TrendingUp, AlertCircle, Plus, Search
} from 'lucide-react';

interface DashboardStats {
  total_cases: number;
  open_cases: number;
  closed_cases: number;
  under_investigation: number;
  by_crime_type: Array<{ crime_type: string; count: number }>;
  by_status: Array<{ status: string; count: number }>;
  by_priority: Array<{ priority: string; count: number }>;
  recent_activities: Array<{
    id: number;
    case_id: number;
    case_title: string;
    description: string;
    author_name: string;
    created_at: string;
  }>;
}

interface DashboardProps {
  onNavigate: (page: string) => void;
}

const COLORS = ['#3B82F6', '#8B5CF6', '#10B981', '#F59E0B', '#EF4444'];
const PRIORITY_COLORS = {
  'High': '#EF4444',
  'Medium': '#F59E0B',
  'Low': '#3B82F6'
};

const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const res = await api.get('/cases/stats');
        setStats(res.data);
      } catch (err: any) {
        setError('Failed to fetch caseload statistics.');
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-muted-foreground">Analyzing Case Files & Generating Reports...</p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-4 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl">
        {error || 'Caseload data not available.'}
      </div>
    );
  }

  // Formatting chart data
  const crimeTypeData = stats.by_crime_type.map(item => ({
    name: item.crime_type,
    count: item.count
  }));

  const priorityData = stats.by_priority.map(item => ({
    name: item.priority,
    value: item.count
  }));

  const formatActivityDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="space-y-8">
      {/* Summary Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Total Cases */}
        <div className="glass-panel p-6 rounded-2xl glow-blue relative overflow-hidden group hover:scale-[1.02] transition-all duration-300">
          <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Total Registered</p>
              <h3 className="text-3xl font-bold text-white mt-1">{stats.total_cases}</h3>
            </div>
            <div className="p-3 bg-blue-500/10 border border-blue-500/30 rounded-xl">
              <Briefcase className="w-5 h-5 text-blue-500" />
            </div>
          </div>
          <div className="text-[10px] text-muted-foreground mt-4 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-blue-500" /> All complaints recorded in desk.
          </div>
        </div>

        {/* Open Cases */}
        <div className="glass-panel p-6 rounded-2xl glow-amber relative overflow-hidden group hover:scale-[1.02] transition-all duration-300">
          <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Open Complaints</p>
              <h3 className="text-3xl font-bold text-white mt-1">{stats.open_cases}</h3>
            </div>
            <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl">
              <FolderOpen className="w-5 h-5 text-amber-500" />
            </div>
          </div>
          <div className="text-[10px] text-muted-foreground mt-4 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5 text-amber-500" /> Preliminary stage investigations.
          </div>
        </div>

        {/* Under Investigation */}
        <div className="glass-panel p-6 rounded-2xl glow-violet relative overflow-hidden group hover:scale-[1.02] transition-all duration-300">
          <div className="absolute top-0 right-0 w-24 h-24 bg-violet-500/5 rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Under Active Probe</p>
              <h3 className="text-3xl font-bold text-white mt-1">{stats.under_investigation}</h3>
            </div>
            <div className="p-3 bg-violet-500/10 border border-violet-500/30 rounded-xl">
              <Flame className="w-5 h-5 text-violet-500" />
            </div>
          </div>
          <div className="text-[10px] text-muted-foreground mt-4 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-violet-500" /> Chargesheets under preparation.
          </div>
        </div>

        {/* Closed Cases */}
        <div className="glass-panel p-6 rounded-2xl glow-emerald relative overflow-hidden group hover:scale-[1.02] transition-all duration-300">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-bl-full pointer-events-none" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Resolved / Closed</p>
              <h3 className="text-3xl font-bold text-white mt-1">{stats.closed_cases}</h3>
            </div>
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl">
              <CheckCircle className="w-5 h-5 text-emerald-500" />
            </div>
          </div>
          <div className="text-[10px] text-muted-foreground mt-4 flex items-center gap-1">
            <CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> Chargesheet filed / Court trial.
          </div>
        </div>
      </div>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Crime Type Chart */}
        <div className="glass-panel p-6 rounded-2xl md:col-span-2 border border-white/5">
          <h4 className="text-sm font-semibold text-white mb-6 uppercase tracking-wider">Caseload by Crime Category</h4>
          <div className="h-64">
            {crimeTypeData.length === 0 ? (
              <div className="flex items-center justify-center h-full text-xs text-muted-foreground">
                No active complaints registered.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={crimeTypeData}>
                  <XAxis dataKey="name" stroke="#9CA3AF" fontSize={10} tickLine={false} />
                  <YAxis stroke="#9CA3AF" fontSize={10} tickLine={false} allowDecimals={false} />
                  <Tooltip 
                    contentStyle={{ background: '#0F0F14', borderColor: '#1F2937', borderRadius: '12px' }}
                    labelStyle={{ color: '#fff', fontSize: '12px', fontWeight: 'bold' }}
                    itemStyle={{ color: '#3B82F6', fontSize: '11px' }}
                  />
                  <Bar dataKey="count" fill="#3B82F6" radius={[4, 4, 0, 0]} barSize={35}>
                    {crimeTypeData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Priority Status Chart */}
        <div className="glass-panel p-6 rounded-2xl border border-white/5">
          <h4 className="text-sm font-semibold text-white mb-6 uppercase tracking-wider">Priority Distribution</h4>
          <div className="h-64 flex flex-col justify-center items-center">
            {priorityData.length === 0 ? (
              <div className="text-xs text-muted-foreground">No priority logs recorded.</div>
            ) : (
              <>
                <ResponsiveContainer width="100%" height="90%">
                  <PieChart>
                    <Pie
                      data={priorityData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {priorityData.map((entry) => (
                        <Cell 
                          key={`cell-${entry.name}`} 
                          fill={PRIORITY_COLORS[entry.name as keyof typeof PRIORITY_COLORS] || '#6B7280'} 
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ background: '#0F0F14', borderColor: '#1F2937', borderRadius: '12px' }}
                      itemStyle={{ fontSize: '11px', color: '#fff' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                {/* Labels Legend */}
                <div className="flex gap-4 text-xs font-semibold mt-2">
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-red-500" /> High</div>
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Medium</div>
                  <div className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Low</div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Timeline and Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Recent Activities Timeline */}
        <div className="glass-panel p-6 rounded-2xl md:col-span-2 border border-white/5">
          <h4 className="text-sm font-semibold text-white mb-6 uppercase tracking-wider">Investigation Diary Stream</h4>
          <div className="space-y-6 max-h-[350px] overflow-y-auto pr-2">
            {stats.recent_activities.length === 0 ? (
              <div className="text-xs text-muted-foreground text-center py-8">
                No recent entries compiled. Add dairy logs inside specific case files.
              </div>
            ) : (
              stats.recent_activities.map((act) => (
                <div key={act.id} className="relative pl-6 border-l border-white/10 pb-1 last:pb-0">
                  {/* Circle indicator */}
                  <div className="absolute -left-1.5 top-1 w-3 h-3 rounded-full bg-blue-500 border border-slate-950 glow-blue" />
                  
                  <div className="flex justify-between items-start">
                    <p className="text-xs font-semibold text-blue-400 hover:underline cursor-pointer truncate mr-2" onClick={() => onNavigate(`case-details-${act.case_id}`)}>
                      {act.case_title}
                    </p>
                    <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                      {formatActivityDate(act.created_at)}
                    </span>
                  </div>
                  <p className="text-xs text-white mt-1.5 line-clamp-2 leading-relaxed bg-white/5 p-3 rounded-xl border border-white/5">
                    {act.description}
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-1.5">
                    Logged by <span className="font-semibold text-white">{act.author_name}</span>
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Quick Actions & Shortcut Desk */}
        <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-4">
          <h4 className="text-sm font-semibold text-white mb-4 uppercase tracking-wider">Investigation Desk</h4>
          
          <button 
            onClick={() => onNavigate('cases')}
            className="w-full flex items-center justify-between p-3.5 bg-blue-600/10 hover:bg-blue-600/20 border border-blue-500/20 hover:border-blue-500/40 rounded-xl transition-all duration-200 text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Plus className="w-4 h-4 text-blue-400" />
              </div>
              <div>
                <p className="text-xs font-semibold text-white">Create New Case</p>
                <p className="text-[10px] text-muted-foreground">Register FIR complaint</p>
              </div>
            </div>
          </button>

          <button 
            onClick={() => onNavigate('cases')}
            className="w-full flex items-center justify-between p-3.5 bg-white/5 hover:bg-white/10 border border-white/10 hover:border-white/20 rounded-xl transition-all duration-200 text-left group"
          >
            <div className="flex items-center gap-3">
              <div className="p-2 bg-white/10 rounded-lg">
                <Search className="w-4 h-4 text-muted-foreground group-hover:text-white" />
              </div>
              <div>
                <p className="text-xs font-semibold text-white">Browse Cases</p>
                <p className="text-[10px] text-muted-foreground">Search and filter caseloads</p>
              </div>
            </div>
          </button>

          <div className="p-4 bg-slate-900/60 rounded-xl border border-white/5 text-[10px] text-muted-foreground leading-relaxed">
            <span className="font-bold text-white block mb-1">CrimeGPT v1.0 Legal System Node</span>
            Includes Gemini legal assistants for Chargesheet formatting, remand templates under Bharatiya Nagarik Suraksha Sanhita (BNSS), and evidentiary guidelines under Bharatiya Sakshya Adhiniyam (BSA).
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
