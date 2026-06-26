import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { 
  ArrowLeft, Brain, Calendar, Clipboard, Download, FileText, 
  Trash2, Upload, AlertCircle, Sparkles, Send, FileCode, CheckCircle, 
  Loader2, User, Info, RefreshCw, Shield
} from 'lucide-react';

interface Evidence {
  id: number;
  name: string;
  description: string;
  evidence_type: string;
  file_path: string | null;
  notes: string | null;
  collected_by: string;
  collected_at: string;
  created_at: string;
}

interface CaseDiary {
  id: number;
  entry_date: string;
  description: string;
  author_name: string;
  created_at: string;
}

interface Document {
  id: number;
  title: string;
  file_path: string;
  doc_type: string;
  uploaded_by: number;
  created_at: string;
}

interface CaseDetailsType {
  id: number;
  case_number: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  crime_type: string;
  incident_date: string;
  ai_summary: string | null;
  ai_recommendations: string | null;
  ai_legal_sections: string | null;
  investigator_name: string;
  created_at: string;
  updated_at: string;
  evidence: Evidence[];
  diary_entries: CaseDiary[];
  documents: Document[];
}

interface CaseDetailsProps {
  caseId: number;
  onBack: () => void;
  onNavigate: (page: string) => void;
}

const CaseDetails: React.FC<CaseDetailsProps> = ({ caseId, onBack, onNavigate }) => {
  const [caseData, setCaseData] = useState<CaseDetailsType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Navigation tabs: 'overview', 'ai', 'diary', 'evidence', 'docs'
  const [activeTab, setActiveTab] = useState('overview');

  // AI Assist Loader
  const [analyzing, setAnalyzing] = useState(false);

  // Diary Input
  const [newDiaryDesc, setNewDiaryDesc] = useState('');
  const [savingDiary, setSavingDiary] = useState(false);

  // Evidence Inputs
  const [showEvidenceModal, setShowEvidenceModal] = useState(false);
  const [newEvidence, setNewEvidence] = useState({
    name: '',
    description: '',
    evidence_type: 'Physical',
    collected_by: '',
    notes: ''
  });
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [savingEvidence, setSavingEvidence] = useState(false);
  const [evidenceError, setEvidenceError] = useState('');

  // OCR state variables
  const [selectedEvidenceForOcr, setSelectedEvidenceForOcr] = useState<Evidence | null>(null);
  const [ocrText, setOcrText] = useState('');
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrError, setOcrError] = useState('');

  // Document Generator Inputs
  const [newDoc, setNewDoc] = useState({
    title: '',
    doc_type: 'Chargesheet'
  });
  const [docFormat, setDocFormat] = useState('pdf'); // pdf or docx
  const [generatingDoc, setGeneratingDoc] = useState(false);
  const [docError, setDocError] = useState('');

  const fetchCaseDetails = async () => {
    try {
      const res = await api.get(`/cases/${caseId}`);
      setCaseData(res.data);
    } catch (err: any) {
      setError('Failed to fetch details for this case.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCaseDetails();
  }, [caseId]);

  // AI Analysis trigger
  const handleTriggerAI = async (force: boolean = false) => {
    setAnalyzing(true);
    try {
      const res = await api.post(`/cases/${caseId}/analyze`, { force_refresh: force });
      setCaseData(prev => prev ? {
        ...prev,
        ai_summary: res.data.ai_summary,
        ai_recommendations: res.data.ai_recommendations,
        ai_legal_sections: res.data.ai_legal_sections
      } : null);
      setActiveTab('ai'); // Switch to AI tab automatically
    } catch (err: any) {
      alert('AI Legal Agent experienced an error. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  // Add Case Diary entry
  const handleAddDiary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDiaryDesc.trim()) return;
    setSavingDiary(true);

    try {
      const res = await api.post(`/cases/${caseId}/diary/`, { description: newDiaryDesc });
      setCaseData(prev => prev ? {
        ...prev,
        diary_entries: [res.data, ...prev.diary_entries]
      } : null);
      setNewDiaryDesc('');
    } catch (err) {
      alert('Failed to log diary entry.');
    } finally {
      setSavingDiary(false);
    }
  };

  // Delete Diary Entry
  const handleDeleteDiary = async (diaryId: number) => {
    if (!confirm('Are you sure you want to delete this diary entry?')) return;
    try {
      await api.delete(`/cases/${caseId}/diary/${diaryId}`);
      setCaseData(prev => prev ? {
        ...prev,
        diary_entries: prev.diary_entries.filter(d => d.id !== diaryId)
      } : null);
    } catch (err) {
      alert('Failed to delete entry.');
    }
  };

  // Add Evidence File Upload
  const handleAddEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    setEvidenceError('');
    setSavingEvidence(true);

    try {
      const formData = new FormData();
      formData.append('name', newEvidence.name);
      formData.append('description', newEvidence.description);
      formData.append('evidence_type', newEvidence.evidence_type);
      formData.append('collected_by', newEvidence.collected_by);
      formData.append('notes', newEvidence.notes);
      if (evidenceFile) {
        formData.append('file', evidenceFile);
      }

      const res = await api.post(`/cases/${caseId}/evidence/`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setCaseData(prev => prev ? {
        ...prev,
        evidence: [...prev.evidence, res.data]
      } : null);
      
      setShowEvidenceModal(false);
      // Reset Form
      setNewEvidence({
        name: '',
        description: '',
        evidence_type: 'Physical',
        collected_by: '',
        notes: ''
      });
      setEvidenceFile(null);
    } catch (err: any) {
      setEvidenceError(err.response?.data?.detail || 'Failed to save evidence.');
    } finally {
      setSavingEvidence(false);
    }
  };

  // Run OCR
  const handleRunOcr = async (evidence: Evidence) => {
    setSelectedEvidenceForOcr(evidence);
    setOcrText('');
    setOcrError('');
    setOcrLoading(true);

    try {
      const res = await api.post(`/cases/${caseId}/evidence/${evidence.id}/ocr`);
      if (res.data.success) {
        setOcrText(res.data.text);
      } else {
        setOcrError(res.data.error || 'OCR failed');
        if (res.data.instructions) {
          setOcrError(prev => `${prev}. ${res.data.instructions}`);
        }
      }
    } catch (err: any) {
      setOcrError('OCR engine communication failed. Verify connection.');
    } finally {
      setOcrLoading(false);
    }
  };

  // Save OCR text to notes
  const handleAppendOcrToNotes = async () => {
    if (!selectedEvidenceForOcr || !ocrText) return;
    try {
      // Append text
      const newNotes = selectedEvidenceForOcr.notes 
        ? `${selectedEvidenceForOcr.notes}\n\n[OCR Text]:\n${ocrText}`
        : `[OCR Text]:\n${ocrText}`;
        
      const formData = new FormData();
      formData.append('notes', newNotes);

      const res = await api.put(`/cases/${caseId}/evidence/${selectedEvidenceForOcr.id}`, formData);
      
      // Update case state
      setCaseData(prev => {
        if (!prev) return null;
        return {
          ...prev,
          evidence: prev.evidence.map(e => e.id === selectedEvidenceForOcr.id ? res.data : e)
        };
      });

      setSelectedEvidenceForOcr(null);
      setOcrText('');
      alert('OCR text successfully appended to evidence notes!');
    } catch (err) {
      alert('Failed to update evidence notes.');
    }
  };

  // Generate Document
  const handleGenerateDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    setDocError('');
    setGeneratingDoc(true);

    const docTitle = newDoc.title.trim() || `${newDoc.doc_type} Draft`;

    try {
      const res = await api.post(`/cases/${caseId}/documents/generate?format_type=${docFormat}`, {
        title: docTitle,
        doc_type: newDoc.doc_type
      });

      setCaseData(prev => prev ? {
        ...prev,
        documents: [...prev.documents, res.data]
      } : null);

      setNewDoc({ title: '', doc_type: 'Chargesheet' });
    } catch (err: any) {
      setDocError(err.response?.data?.detail || 'Failed to generate document templates.');
    } finally {
      setGeneratingDoc(false);
    }
  };

  // Download Document
  const handleDownloadDoc = (docId: number) => {
    const token = localStorage.getItem('crimegpt_token');
    const url = `http://localhost:8000/api/cases/${caseId}/documents/${docId}/download?token=${token}`;
    // Fetch file via dynamic anchor tag to allow browser download
    const link = document.createElement('a');
    link.href = url;
    // Set headers if required, but standard fetch or simple download with token parameter works:
    // If backend requires standard Bearer auth, we can fetch as blob, but our backend router download 
    // endpoint supports Bearer. Wait, standard downloads can trigger via window.open or fetch:
    // Let's perform a fetch and download to include the Authorization header securely!
    api.get(`/cases/${caseId}/documents/${docId}/download`, { responseType: 'blob' })
      .then(res => {
        const blob = new Blob([res.data], { type: 'application/octet-stream' });
        const downloadUrl = window.URL.createObjectURL(blob);
        link.href = downloadUrl;
        
        // Find filename
        const docRecord = caseData?.documents.find(d => d.id === docId);
        const name = docRecord ? docRecord.file_path.split(/[\\/]/).pop() : 'document.pdf';
        link.download = name || 'document.pdf';
        
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.URL.revokeObjectURL(downloadUrl);
      })
      .catch(() => {
        alert('File download failed.');
      });
  };

  // Delete Document
  const handleDeleteDoc = async (docId: number) => {
    if (!confirm('Are you sure you want to delete this document?')) return;
    try {
      await api.delete(`/cases/${caseId}/documents/${docId}`);
      setCaseData(prev => prev ? {
        ...prev,
        documents: prev.documents.filter(d => d.id !== docId)
      } : null);
    } catch (err) {
      alert('Failed to delete document.');
    }
  };

  // Delete Case
  const handleDeleteCase = async () => {
    if (!confirm('CRITICAL WARNING: This will permanently delete this case file along with all evidence, timeline entries, and generated chargesheet files. Proceed?')) return;
    try {
      await api.delete(`/cases/${caseId}`);
      onNavigate('cases');
    } catch (err) {
      alert('Failed to delete case.');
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

  const formatDate = (dateStr: string) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-muted-foreground">Opening secure case registry...</p>
      </div>
    );
  }

  if (error || !caseData) {
    return (
      <div className="space-y-4">
        <button onClick={onBack} className="flex items-center gap-2 text-xs text-blue-400 hover:underline">
          <ArrowLeft className="w-4 h-4" /> Back to Cases
        </button>
        <div className="p-4 bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl">
          {error || 'Case records could not be fetched.'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Case Header Details Card */}
      <div className="glass-panel p-6 rounded-2xl border border-white/5 relative overflow-hidden">
        {/* Top visual glow */}
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
        
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <button onClick={onBack} className="flex items-center gap-1.5 text-xs text-blue-400 hover:text-blue-300 font-semibold mb-2">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to cases list
            </button>
            
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-bold text-blue-400 bg-blue-500/10 px-2.5 py-0.5 rounded border border-blue-500/10">
                {caseData.case_number}
              </span>
              <span className="text-[10px] text-muted-foreground bg-white/5 border border-white/10 px-2 py-0.5 rounded font-semibold">
                {caseData.crime_type}
              </span>
              <span className={`text-[10px] font-semibold border px-2 py-0.5 rounded-full ${getPriorityBadgeClass(caseData.priority)}`}>
                {caseData.priority} Priority
              </span>
              <span className={`text-[10px] font-semibold border px-2 py-0.5 rounded-full ${getStatusBadgeClass(caseData.status)}`}>
                {caseData.status}
              </span>
            </div>

            <h1 className="text-xl md:text-2xl font-bold text-white leading-tight">{caseData.title}</h1>
            
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[10px] text-muted-foreground">
              <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> Incident: {formatDate(caseData.incident_date)}</span>
              <span className="flex items-center gap-1"><User className="w-3.5 h-3.5" /> Investigating Officer: <span className="text-white font-semibold">{caseData.investigator_name}</span></span>
            </div>
          </div>

          {/* Header Action Buttons */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => handleTriggerAI(false)}
              disabled={analyzing}
              className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-semibold rounded-xl px-4 py-2.5 shadow-lg shadow-blue-500/10 disabled:opacity-50"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Running Legal Agent...
                </>
              ) : (
                <>
                  <Brain className="w-4 h-4" />
                  AI Legal Assist
                </>
              )}
            </button>
            <button
              onClick={handleDeleteCase}
              className="p-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-xl transition-all duration-200"
              title="Delete Case File"
            >
              <Trash2 className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Tabs Switcher Navigation */}
      <div className="flex border-b border-white/5 gap-1 flex-wrap">
        {[
          { id: 'overview', label: 'File Overview', icon: Clipboard },
          { id: 'ai', label: 'AI Legal Assist', icon: Sparkles },
          { id: 'diary', label: 'Investigation Diary', icon: FileText },
          { id: 'evidence', label: 'Evidence Vault', icon: Upload },
          { id: 'docs', label: 'Official Documents', icon: FileCode },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-3 text-xs font-semibold border-b-2 transition-all duration-200 ${
                isActive
                  ? 'border-blue-500 text-blue-400 bg-white/[0.01]'
                  : 'border-transparent text-muted-foreground hover:text-white hover:bg-white/[0.01]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tabs Content */}
      <div className="space-y-6">
        
        {/* 1. OVERVIEW TAB */}
        {activeTab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Description Block */}
            <div className="glass-panel p-6 rounded-2xl border border-white/5 md:col-span-2 space-y-4">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Statement of Allegation</h3>
              <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap bg-white/5 p-4 rounded-xl border border-white/5">
                {caseData.description}
              </p>
            </div>
            
            {/* File Statistics Panel */}
            <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-6">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">File Registry Summary</h3>
              
              <div className="space-y-4">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">Evidence Logged</span>
                  <span className="font-semibold text-white bg-white/5 px-2 py-0.5 rounded-md border border-white/5">{caseData.evidence.length} items</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">Diary Entries</span>
                  <span className="font-semibold text-white bg-white/5 px-2 py-0.5 rounded-md border border-white/5">{caseData.diary_entries.length} logs</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">Documents Generated</span>
                  <span className="font-semibold text-white bg-white/5 px-2 py-0.5 rounded-md border border-white/5">{caseData.documents.length} drafts</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-muted-foreground">Registry Registered</span>
                  <span className="font-semibold text-slate-300">{new Date(caseData.created_at).toLocaleDateString('en-IN')}</span>
                </div>
              </div>

              {!caseData.ai_summary && (
                <div className="p-4 bg-blue-600/10 border border-blue-500/20 rounded-xl space-y-3">
                  <p className="text-[11px] text-blue-300 leading-normal">
                    AI assistance is pending. Trigger the legal agent to summarize statements and suggest legal sections.
                  </p>
                  <button
                    onClick={() => handleTriggerAI(false)}
                    disabled={analyzing}
                    className="w-full flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold rounded-lg py-2 transition-all duration-200"
                  >
                    <Brain className="w-3.5 h-3.5" /> Initialize AI Desk
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. AI ASSIST TAB */}
        {activeTab === 'ai' && (
          <div className="space-y-6">
            {!caseData.ai_summary ? (
              <div className="glass-panel p-12 text-center rounded-2xl border border-white/5 space-y-4">
                <Brain className="w-12 h-12 text-muted-foreground mx-auto animate-pulse" />
                <h4 className="text-sm font-semibold text-white">AI Legal Analysis Pending</h4>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  Click below to generate chronological incident summaries, physical search recommendations, and BNS/BNSS/BSA legal section suggestions.
                </p>
                <button
                  onClick={() => handleTriggerAI(false)}
                  disabled={analyzing}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl px-5 py-2.5 mx-auto transition-all duration-200 shadow-lg shadow-blue-600/10"
                >
                  {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Brain className="w-4 h-4" />}
                  Generate AI Analysis
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {/* AI Summary and Recommendations */}
                <div className="md:col-span-2 space-y-6">
                  
                  {/* Summary */}
                  <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-3">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Clipboard className="w-4 h-4 text-blue-500" /> Chronological Case Summary
                    </h4>
                    <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap bg-white/5 p-4 rounded-xl border border-white/5">
                      {caseData.ai_summary}
                    </p>
                  </div>

                  {/* Recommendations */}
                  <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-3">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 text-amber-500" /> Investigation Recommendations
                    </h4>
                    <div className="text-sm text-slate-300 leading-relaxed whitespace-pre-wrap bg-white/5 p-4 rounded-xl border border-white/5">
                      {caseData.ai_recommendations}
                    </div>
                  </div>
                </div>

                {/* Suggested Legal Sections & Actions */}
                <div className="space-y-6">
                  
                  {/* Legal Sections */}
                  <div className="glass-panel p-6 rounded-2xl border border-white/5 space-y-3 relative overflow-hidden">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Shield className="w-4 h-4 text-blue-500" /> Applicable Penal Codes (BNS)
                    </h4>
                    <div className="text-xs text-slate-300 leading-relaxed whitespace-pre-wrap bg-white/5 p-4 rounded-xl border border-white/5 overflow-y-auto max-h-[300px]">
                      {caseData.ai_legal_sections}
                    </div>
                  </div>

                  {/* Refresh AI Analysis */}
                  <div className="glass-panel p-4 rounded-2xl border border-white/5 space-y-3">
                    <span className="text-[10px] text-muted-foreground flex items-center gap-1"><Info className="w-3.5 h-3.5" /> Re-triggering AI overwrites current summaries with updated evidence.</span>
                    <button
                      onClick={() => handleTriggerAI(true)}
                      disabled={analyzing}
                      className="w-full flex items-center justify-center gap-1.5 bg-white/5 hover:bg-white/10 text-white text-xs font-semibold rounded-xl py-2.5 border border-white/10"
                    >
                      {analyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                      Re-Analyze with CrimeGPT
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. DIARY TAB */}
        {activeTab === 'diary' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Diary Log List */}
            <div className="md:col-span-2 space-y-6">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Investigation Chronology Logs</h4>
              
              <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                {caseData.diary_entries.length === 0 ? (
                  <div className="glass-panel p-10 text-center rounded-2xl border border-white/5 text-xs text-muted-foreground">
                    Diary is empty. Log statements or search actions on the right panel.
                  </div>
                ) : (
                  caseData.diary_entries.map((entry) => (
                    <div key={entry.id} className="glass-panel p-4 rounded-xl border border-white/5 relative group">
                      <div className="flex justify-between items-start text-[10px] text-muted-foreground mb-2">
                        <span className="flex items-center gap-1"><User className="w-3.5 h-3.5 text-blue-400" /> Logged by: <span className="font-semibold text-white">{entry.author_name}</span></span>
                        <span>{formatDate(entry.entry_date)}</span>
                      </div>
                      <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">{entry.description}</p>
                      
                      <button
                        onClick={() => handleDeleteDiary(entry.id)}
                        className="absolute right-3.5 bottom-3.5 p-1 text-muted-foreground hover:text-red-400 opacity-0 group-hover:opacity-100 transition-all duration-200"
                        title="Delete entry"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Add Entry Form */}
            <div className="glass-panel p-6 rounded-2xl border border-white/5 h-fit space-y-4">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Log Diary Action</h4>
              
              <form onSubmit={handleAddDiary} className="space-y-4">
                <textarea
                  rows={6}
                  placeholder="Record crime scene notes, suspect confession disclosures, witness interview summaries, or local survey search actions taken..."
                  value={newDiaryDesc}
                  onChange={(e) => setNewDiaryDesc(e.target.value)}
                  required
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-4 text-xs text-white placeholder-muted-foreground resize-none"
                />
                
                <button
                  type="submit"
                  disabled={savingDiary || !newDiaryDesc.trim()}
                  className="w-full flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl py-2.5 text-xs font-semibold transition-all duration-200 disabled:opacity-50"
                >
                  {savingDiary ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  Register Diary Log
                </button>
              </form>
            </div>
          </div>
        )}

        {/* 4. EVIDENCE TAB */}
        {activeTab === 'evidence' && (
          <div className="space-y-6">
            
            {/* Header + Add button */}
            <div className="flex items-center justify-between gap-4">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Evidence Locker</h4>
              <button
                onClick={() => setShowEvidenceModal(true)}
                className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold rounded-xl px-4 py-2 transition-all duration-200 shadow-lg shadow-blue-600/10"
              >
                <Upload className="w-4 h-4" /> Add Evidence Item
              </button>
            </div>

            {/* Split layout: OCR Panel & Evidence Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Evidence list grid */}
              <div className="md:col-span-2 space-y-4 max-h-[550px] overflow-y-auto pr-2">
                {caseData.evidence.length === 0 ? (
                  <div className="glass-panel p-12 text-center rounded-2xl border border-white/5 text-xs text-muted-foreground">
                    Evidence vault is empty. Upload digital logs, photographs, or witness scripts.
                  </div>
                ) : (
                  caseData.evidence.map((ev) => (
                    <div key={ev.id} className="glass-panel p-4 rounded-xl border border-white/5 flex justify-between items-start gap-4">
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold text-xs text-white">{ev.name}</span>
                          <span className="text-[9px] text-blue-400 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded-full font-bold">
                            {ev.evidence_type}
                          </span>
                        </div>
                        {ev.description && <p className="text-xs text-muted-foreground">{ev.description}</p>}
                        {ev.notes && (
                          <div className="text-[11px] text-slate-300 bg-white/5 p-2.5 rounded border border-white/5 font-mono max-h-32 overflow-y-auto whitespace-pre-wrap">
                            {ev.notes}
                          </div>
                        )}
                        <div className="text-[9px] text-muted-foreground flex items-center gap-3 pt-1">
                          <span>Collected by: <span className="text-slate-300 font-semibold">{ev.collected_by}</span></span>
                          <span>On: {new Date(ev.collected_at).toLocaleDateString('en-IN')}</span>
                        </div>
                      </div>

                      {/* Evidence Item Actions */}
                      <div className="flex items-center gap-2">
                        {ev.file_path && (
                          <button
                            onClick={() => handleRunOcr(ev)}
                            className="flex items-center gap-1 bg-white/5 hover:bg-blue-600/20 border border-white/10 hover:border-blue-500/30 text-white rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition-all duration-200"
                          >
                            <Brain className="w-3.5 h-3.5 text-blue-400" />
                            Run OCR
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* OCR Text Result Panel */}
              <div className="glass-panel p-5 rounded-2xl border border-white/5 h-fit space-y-4">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Brain className="w-4 h-4 text-blue-500 animate-pulse" /> OCR Evidence Reader
                </h4>
                
                {selectedEvidenceForOcr ? (
                  <div className="space-y-4">
                    <div className="text-xs border-b border-white/5 pb-2">
                      <p className="text-muted-foreground">Processing File:</p>
                      <p className="font-mono text-white truncate">{selectedEvidenceForOcr.file_path?.split(/[\\/]/).pop()}</p>
                    </div>

                    {ocrLoading ? (
                      <div className="flex flex-col items-center justify-center py-10 gap-3">
                        <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                        <p className="text-[10px] text-muted-foreground">Running Tesseract Optical Scan...</p>
                      </div>
                    ) : ocrError ? (
                      <div className="p-3 text-[10px] bg-amber-500/10 border border-amber-500/20 text-amber-400 rounded-lg leading-normal">
                        {ocrError}
                      </div>
                    ) : ocrText ? (
                      <div className="space-y-3 animate-fade-in">
                        <textarea
                          readOnly
                          rows={8}
                          value={ocrText}
                          className="w-full bg-slate-900 border border-white/10 rounded-xl p-3 text-[11px] font-mono text-slate-300 resize-none"
                        />
                        <button
                          onClick={handleAppendOcrToNotes}
                          className="w-full flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl py-2 text-xs font-semibold transition-all duration-200"
                        >
                          <CheckCircle className="w-3.5 h-3.5" /> Save OCR text to Notes
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs text-muted-foreground">Triggering scan...</p>
                    )}

                    <button
                      onClick={() => setSelectedEvidenceForOcr(null)}
                      className="w-full text-center text-[10px] text-muted-foreground hover:text-white"
                    >
                      Clear Desk
                    </button>
                  </div>
                ) : (
                  <div className="text-xs text-muted-foreground leading-normal py-6 text-center">
                    Select an evidence item from the locker panel and click <strong className="text-blue-400">Run OCR</strong> to extract digital text logs.
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 5. DOCUMENT GENERATOR TAB */}
        {activeTab === 'docs' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Generated Documents list */}
            <div className="md:col-span-2 space-y-6">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Official Case Drafts & Briefings</h4>
              
              <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
                {caseData.documents.length === 0 ? (
                  <div className="glass-panel p-10 text-center rounded-2xl border border-white/5 text-xs text-muted-foreground">
                    No official generated drafts recorded. Use the compiler panel on the right.
                  </div>
                ) : (
                  caseData.documents.map((doc) => {
                    const ext = doc.file_path.split('.').pop()?.toUpperCase() || 'PDF';
                    return (
                      <div key={doc.id} className="glass-panel p-4 rounded-xl border border-white/5 flex justify-between items-center gap-4 hover:border-white/10 transition-all duration-200">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 rounded-xl">
                            <FileCode className="w-5 h-5 text-blue-400" />
                          </div>
                          <div className="overflow-hidden">
                            <p className="text-xs font-semibold text-white truncate">{doc.title}</p>
                            <p className="text-[9px] text-muted-foreground flex items-center gap-2 pt-1 flex-wrap">
                              <span>Format: <span className="text-blue-400 font-bold">{ext}</span></span>
                              <span>Category: <span className="text-slate-300 font-semibold">{doc.doc_type}</span></span>
                              <span>On: {new Date(doc.created_at).toLocaleDateString('en-IN')}</span>
                            </p>
                          </div>
                        </div>
                        
                        {/* Doc Actions */}
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleDownloadDoc(doc.id)}
                            className="p-2 bg-white/5 hover:bg-blue-600 text-white rounded-lg border border-white/10 hover:border-blue-500/30 transition-all duration-200"
                            title="Download file"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteDoc(doc.id)}
                            className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg border border-red-500/20 transition-all duration-200"
                            title="Delete file"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Document Generation form */}
            <div className="glass-panel p-6 rounded-2xl border border-white/5 h-fit space-y-4">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Generate Official Requisitions</h4>

              {docError && (
                <div className="p-3 text-[10px] bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg">
                  {docError}
                </div>
              )}

              <form onSubmit={handleGenerateDoc} className="space-y-4">
                {/* Document Type */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground" htmlFor="doc-template">
                    Select Indian Legal Template
                  </label>
                  <select
                    id="doc-template"
                    value={newDoc.doc_type}
                    onChange={(e) => setNewDoc({ ...newDoc, doc_type: e.target.value })}
                    className="w-full bg-slate-900 border border-white/10 rounded-xl py-2.5 px-4 text-xs text-white"
                  >
                    <option value="Chargesheet">Chargesheet Draft (BNS Sec 230)</option>
                    <option value="Remand Letter">Police Remand Request (BNSS Sec 187)</option>
                    <option value="Medical Exam Request">Medical Examination Request (BNSS Sec 51)</option>
                    <option value="Seizure Receipt">Seizure Memo / Receipt (BNSS Sec 185)</option>
                  </select>
                </div>

                {/* Doc Title */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground" htmlFor="doc-title">
                    Custom Document Title (Optional)
                  </label>
                  <input
                    id="doc-title"
                    type="text"
                    placeholder="e.g. NIC Theft Seizure Memo"
                    value={newDoc.title}
                    onChange={(e) => setNewDoc({ ...newDoc, title: e.target.value })}
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-4 text-xs text-white placeholder-muted-foreground"
                  />
                </div>

                {/* Format selection */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground">
                    Output Format
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDocFormat('pdf')}
                      className={`py-2 px-3 text-xs font-bold border rounded-xl transition-all duration-200 ${
                        docFormat === 'pdf'
                          ? 'bg-blue-600/10 text-blue-400 border-blue-500/30'
                          : 'bg-white/5 text-muted-foreground border-transparent'
                      }`}
                    >
                      PDF (Non-modifiable)
                    </button>
                    <button
                      type="button"
                      onClick={() => setDocFormat('docx')}
                      className={`py-2 px-3 text-xs font-bold border rounded-xl transition-all duration-200 ${
                        docFormat === 'docx'
                          ? 'bg-blue-600/10 text-blue-400 border-blue-500/30'
                          : 'bg-white/5 text-muted-foreground border-transparent'
                      }`}
                    >
                      Word / DOCX (Editable)
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={generatingDoc}
                  className="w-full flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl py-2.5 text-xs font-semibold transition-all duration-200"
                >
                  {generatingDoc ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileCode className="w-4 h-4" />}
                  Compile Document Draft
                </button>
              </form>
            </div>
          </div>
        )}
      </div>

      {/* 6. UPLOAD EVIDENCE MODAL */}
      {showEvidenceModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="glass-panel w-full max-w-md rounded-2xl p-6 border border-white/10 shadow-2xl relative">
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/20 to-transparent" />
            
            <h3 className="text-lg font-bold text-white mb-4 uppercase tracking-wider">Log Physical / Digital Evidence</h3>

            {evidenceError && (
              <div className="p-3 text-xs bg-red-500/10 border border-red-500/30 text-red-400 rounded-xl mb-4">
                {evidenceError}
              </div>
            )}

            <form onSubmit={handleAddEvidence} className="space-y-4">
              {/* Name */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground" htmlFor="evidence-name">
                  Evidence Item Name / Label
                </label>
                <input
                  id="evidence-name"
                  type="text"
                  placeholder="e.g. CCTV recording CD, Gold Chain recovered"
                  value={newEvidence.name}
                  onChange={(e) => setNewEvidence({ ...newEvidence, name: e.target.value })}
                  required
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-4 text-xs text-white placeholder-muted-foreground"
                />
              </div>

              {/* Type & Collector */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground" htmlFor="evidence-type">
                    Evidence Category
                  </label>
                  <select
                    id="evidence-type"
                    value={newEvidence.evidence_type}
                    onChange={(e) => setNewEvidence({ ...newEvidence, evidence_type: e.target.value })}
                    className="w-full bg-slate-900 border border-white/10 rounded-xl py-2.5 px-4 text-xs text-white"
                  >
                    <option value="Physical">Physical Exhibit</option>
                    <option value="Digital">Digital / Electronic</option>
                    <option value="Documentary">Documentary Proof</option>
                    <option value="Witness Statement">Witness Testimony</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-muted-foreground" htmlFor="evidence-collector">
                    Seizing Officer Name
                  </label>
                  <input
                    id="evidence-collector"
                    type="text"
                    placeholder="e.g. IO Rajesh Kumar"
                    value={newEvidence.collected_by}
                    onChange={(e) => setNewEvidence({ ...newEvidence, collected_by: e.target.value })}
                    required
                    className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-4 text-xs text-white placeholder-muted-foreground"
                  />
                </div>
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground" htmlFor="evidence-desc">
                  State of Exhibit on Seizure
                </label>
                <textarea
                  id="evidence-desc"
                  rows={2}
                  placeholder="Detail condition, seal number, or serial numbers..."
                  value={newEvidence.description}
                  onChange={(e) => setNewEvidence({ ...newEvidence, description: e.target.value })}
                  className="w-full bg-white/5 border border-white/10 rounded-xl py-2.5 px-4 text-xs text-white placeholder-muted-foreground resize-none"
                />
              </div>

              {/* File Upload Selector */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-muted-foreground">
                  Attach Exhibit File (Images, PDF for OCR text scan)
                </label>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 cursor-pointer bg-white/5 hover:bg-white/10 text-white border border-white/10 rounded-xl px-4 py-2.5 text-xs font-semibold transition-all duration-200">
                    <Upload className="w-3.5 h-3.5" />
                    {evidenceFile ? 'Change File' : 'Select File'}
                    <input
                      type="file"
                      onChange={(e) => setEvidenceFile(e.target.files?.[0] || null)}
                      className="hidden"
                      accept=".png,.jpg,.jpeg,.webp,.pdf"
                    />
                  </label>
                  <span className="text-[10px] text-muted-foreground truncate max-w-[200px]">
                    {evidenceFile ? evidenceFile.name : 'No file attached'}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEvidenceModal(false)}
                  className="px-4 py-2.5 border border-white/10 rounded-xl text-xs font-semibold text-muted-foreground hover:text-white transition-all duration-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEvidence}
                  className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl px-5 py-2.5 text-xs font-semibold transition-all duration-200 disabled:opacity-50"
                >
                  {savingEvidence ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  Save Exhibit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CaseDetails;
