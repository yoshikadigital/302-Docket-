import React, { useState } from 'react';
import {
  FileText,
  Shield,
  ExternalLink,
  Plus,
  X,
  Save,
} from 'lucide-react';
import { InterviewRecord, TranscriptLine } from '../../types.ts';
import { archiveInterviewRecords } from '../../data/archiveVaultData.ts';

interface InterviewRecordVaultProps {
  onOpenCase?: (slug: string) => void;
}

const CASE_FILTERS = [
  { id: 'all', label: 'ALL CASES' },
  { id: '001', label: '#001 RAMSEY' },
  { id: '002', label: '#002 GSK' },
  { id: '003', label: '#003 PETITO' },
  { id: '004', label: '#004 LINDBERGH' },
  { id: '005', label: '#005 WETTERLING' },
  { id: '006', label: '#006 NASSAR' },
  { id: '007', label: '#007 EPSTEIN' },
];

export const InterviewRecordVault: React.FC<InterviewRecordVaultProps> = ({ onOpenCase }) => {
  const [selectedRecordId, setSelectedRecordId] = useState<string>(archiveInterviewRecords[0].id);
  const [filterQuoteType, setFilterQuoteType] = useState<'all' | 'quotes_only' | 'summaries_only'>('all');
  const [activeCaseFilter, setActiveCaseFilter] = useState<string>('all');

  // Custom transcript entries added by investigator
  const [customTranscripts, setCustomTranscripts] = useState<Record<string, TranscriptLine[]>>(() => {
    try {
      const saved = localStorage.getItem('docket_custom_transcripts');
      return saved ? JSON.parse(saved) : {};
    } catch (_) {
      return {};
    }
  });

  // Add transcript modal state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTimestamp, setNewTimestamp] = useState('00:15:30');
  const [newSpeaker, setNewSpeaker] = useState('');
  const [newRole, setNewRole] = useState('Witness / Examiner');
  const [newText, setNewText] = useState('');
  const [newIsQuote, setNewIsQuote] = useState(true);

  const allRecords = archiveInterviewRecords;
  const activeRecord = allRecords.find((r) => r.id === selectedRecordId) || allRecords[0];

  const handleSelectRecord = (id: string) => {
    setSelectedRecordId(id);
  };

  const handleAddTranscriptLine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSpeaker.trim() || !newText.trim()) return;

    const newLine: TranscriptLine = {
      timestamp: newTimestamp.trim() || '00:00:00',
      speaker: newSpeaker.trim().toUpperCase(),
      speakerRole: newRole.trim(),
      text: newText.trim(),
      isDirectQuote: newIsQuote,
    };

    const updatedMap = {
      ...customTranscripts,
      [activeRecord.id]: [...(customTranscripts[activeRecord.id] || []), newLine],
    };

    setCustomTranscripts(updatedMap);
    try {
      localStorage.setItem('docket_custom_transcripts', JSON.stringify(updatedMap));
    } catch (_) {}

    setIsAddModalOpen(false);
    setNewText('');
    setNewSpeaker('');
  };

  // Combine static and custom transcripts
  const allTranscripts = [
    ...activeRecord.transcripts,
    ...(customTranscripts[activeRecord.id] || []),
  ];

  const filteredTranscripts = allTranscripts.filter((line) => {
    if (filterQuoteType === 'quotes_only') return line.isDirectQuote;
    if (filterQuoteType === 'summaries_only') return !line.isDirectQuote;
    return true;
  });

  const filteredRecords = allRecords.filter((rec) => {
    if (activeCaseFilter === 'all') return true;
    return rec.caseNumber.includes(activeCaseFilter);
  });

  return (
    <div className="flex flex-col md:flex-row h-full bg-[#0a0c10] text-zinc-300 font-tech select-none overflow-hidden">
      {/* Left Sidebar: Transcript Selector */}
      <div className="w-full md:w-84 max-h-[38%] md:max-h-none bg-[#0f1217] border-b md:border-b-0 md:border-r border-[#262c36] flex flex-col shrink-0">
        <div className="p-3 border-b border-[#262c36] flex items-center justify-between">
          <div className="flex items-center space-x-1.5 text-xs font-mono text-amber-400">
            <FileText className="w-4 h-4 text-red-500" />
            <span className="font-bold">FD-302 TRANSCRIPT VAULT</span>
          </div>
          <span className="text-[10px] font-mono text-zinc-500">
            {allRecords.length} RECORDS
          </span>
        </div>

        {/* Case-Wise Filter Pills */}
        <div className="p-2 bg-[#0c0e12] border-b border-[#262c36] flex items-center space-x-1 overflow-x-auto text-[10px] font-mono">
          {CASE_FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setActiveCaseFilter(f.id)}
              className={`px-2 py-0.5 rounded whitespace-nowrap ${
                activeCaseFilter === f.id
                  ? 'bg-amber-950 text-amber-300 border border-amber-600 font-bold'
                  : 'text-zinc-400 hover:text-zinc-200 bg-zinc-900 border border-zinc-800'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Record List */}
        <div className="flex-1 overflow-y-auto divide-y divide-zinc-900">
          {filteredRecords.map((rec) => {
            const isSelected = rec.id === activeRecord.id;
            return (
              <button
                key={rec.id}
                onClick={() => handleSelectRecord(rec.id)}
                className={`w-full p-3 text-left transition-colors flex flex-col space-y-1 ${
                  isSelected
                    ? 'bg-zinc-800/90 border-l-4 border-amber-500'
                    : 'hover:bg-zinc-900/60'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono">
                  <span className="px-1.5 py-0.2 bg-red-950/80 text-red-300 border border-red-800 rounded font-bold">
                    {rec.caseNumber.split('-')[1] ? `CASE ${rec.caseNumber.split('-')[1]}` : rec.caseNumber}
                  </span>
                  <span className="text-amber-400 font-bold">TRANSCRIPT</span>
                </div>
                <div className="text-xs font-bold text-zinc-200 line-clamp-1 font-mono">
                  {rec.interviewee}
                </div>
                <div className="text-[11px] text-zinc-400 truncate">
                  {rec.location}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right Content Area: Transcript Viewer */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-zinc-950">
        {/* Record Header Strip */}
        <div className="p-4 bg-[#11141b] border-b border-[#262c36] space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center space-x-2 text-[10px] font-mono mb-1">
                <span className="px-2 py-0.5 bg-amber-950 text-amber-300 border border-amber-800 rounded font-bold uppercase">
                  {activeRecord.caseNumber}
                </span>
                <span className="text-zinc-500 uppercase tracking-widest">
                  {activeRecord.classification}
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-bold font-editorial text-zinc-100">
                {activeRecord.title}
              </h2>
            </div>

            {/* Actions: Add Transcript & Quote Filter */}
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="px-2.5 py-1 bg-emerald-950 hover:bg-emerald-900 border border-emerald-600 text-emerald-300 text-xs font-mono rounded flex items-center space-x-1 font-bold shadow-[0_0_10px_rgba(16,185,129,0.2)]"
                title="Add new dialogue or witness statement to this transcript"
              >
                <Plus className="w-3.5 h-3.5 text-emerald-400" />
                <span>+ ADD TRANSCRIPT</span>
              </button>

              <div className="flex items-center space-x-1 bg-zinc-900 p-1 border border-zinc-800 rounded text-[10px] font-mono">
                <button
                  onClick={() => setFilterQuoteType('all')}
                  className={`px-2 py-0.5 rounded ${
                    filterQuoteType === 'all' ? 'bg-zinc-800 text-phosphor' : 'text-zinc-500'
                  }`}
                >
                  ALL
                </button>
                <button
                  onClick={() => setFilterQuoteType('quotes_only')}
                  className={`px-2 py-0.5 rounded ${
                    filterQuoteType === 'quotes_only' ? 'bg-zinc-800 text-emerald-400' : 'text-zinc-500'
                  }`}
                >
                  DIRECT QUOTES
                </button>
                <button
                  onClick={() => setFilterQuoteType('summaries_only')}
                  className={`px-2 py-0.5 rounded ${
                    filterQuoteType === 'summaries_only' ? 'bg-zinc-800 text-amber-400' : 'text-zinc-500'
                  }`}
                >
                  SUMMARIES
                </button>
              </div>
            </div>
          </div>

          {/* Metadata Badges */}
          <div className="flex flex-wrap gap-2 text-[11px] font-mono text-zinc-400 pt-1">
            <span className="bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded">
              INTERVIEWEE: <strong className="text-zinc-200">{activeRecord.interviewee}</strong>
            </span>
            <span className="bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded">
              DATE: <strong className="text-zinc-200">{activeRecord.date}</strong>
            </span>
            <span className="bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded">
              VENUE: <strong className="text-zinc-200">{activeRecord.location}</strong>
            </span>
          </div>

          <div className="text-[10px] font-mono text-zinc-500 flex items-center space-x-1 pt-1">
            <Shield className="w-3.5 h-3.5 text-emerald-500" />
            <span>ETHICAL MANDATE: No invented dialogue. Original citations strictly preserved.</span>
          </div>
        </div>


        {/* Transcript Dialogue Scroll Window */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 font-mono text-xs">
          {filteredTranscripts.map((line, idx) => (
            <div
              key={idx}
              className={`p-3.5 rounded border transition-all ${
                line.isDirectQuote
                  ? 'bg-zinc-900/90 border-zinc-800 hover:border-zinc-700'
                  : 'bg-amber-950/20 border-amber-900/50'
              }`}
            >
              {/* Speaker Header */}
              <div className="flex items-center justify-between mb-2 pb-1 border-b border-zinc-800/80">
                <div className="flex items-center space-x-2">
                  <span className="px-1.5 py-0.5 bg-zinc-800 text-zinc-400 text-[10px] rounded">
                    {line.timestamp}
                  </span>
                  <span
                    className={`font-bold tracking-wide uppercase ${
                      line.isDirectQuote ? 'text-zinc-200' : 'text-amber-400'
                    }`}
                  >
                    {line.speaker}
                  </span>
                  <span className="text-[10px] text-zinc-500">
                    ({line.speakerRole})
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  {/* Badge: Direct Quote vs Summary */}
                  <span
                    className={`text-[9px] font-bold px-1.5 py-0.5 rounded tracking-wider ${
                      line.isDirectQuote
                        ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                        : 'bg-amber-950 text-amber-300 border border-amber-800'
                    }`}
                  >
                    {line.isDirectQuote ? 'VERIFIED DIRECT QUOTE' : 'OFFICIAL INVESTIGATIVE SUMMARY'}
                  </span>
                </div>
              </div>

              {/* Spoken Text */}
              <p
                className={`leading-relaxed text-sm ${
                  line.isDirectQuote
                    ? 'font-typewriter text-zinc-200 pl-2 border-l-2 border-emerald-600'
                    : 'text-zinc-300 font-mono italic pl-2 border-l-2 border-amber-600'
                }`}
              >
                {line.isDirectQuote ? `"${line.text}"` : line.text}
              </p>

              {line.editorialNote && (
                <div className="mt-2 text-[10px] text-zinc-500 font-mono">
                  [NOTE: {line.editorialNote}]
                </div>
              )}
            </div>
          ))}

          {/* Citation Box */}
          <div className="mt-6 p-3 bg-zinc-900/60 border border-zinc-800 rounded text-[11px] font-mono text-zinc-400">
            <span className="text-zinc-500 block text-[9px] uppercase">
              ARCHIVE SOURCE CITATION:
            </span>
            <span className="text-amber-300">{activeRecord.sourceCitation}</span>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-3 bg-[#0d1015] border-t border-[#262c36] flex items-center justify-between text-xs font-mono">
          <span className="text-zinc-500 text-[11px]">
            TRANSCRIPT SEGMENTS: {filteredTranscripts.length} OF {allTranscripts.length}
          </span>
          {onOpenCase && activeRecord.caseSlug && (
            <button
              onClick={() => onOpenCase(activeRecord.caseSlug)}
              className="px-3 py-1 bg-red-950 hover:bg-red-900 border border-red-700 text-red-200 text-xs font-mono rounded flex items-center space-x-1"
            >
              <span>INSPECT CASE DOSSIER</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Modal: Add Custom Transcript Segment */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#12161f] border-2 border-emerald-500/80 rounded-lg max-w-md w-full p-5 shadow-2xl font-mono text-xs text-zinc-200">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
              <div className="flex items-center space-x-2 text-emerald-400 font-bold">
                <FileText className="w-4 h-4 text-emerald-400" />
                <span>APPEND TRANSCRIPT ENTRY</span>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-zinc-400 hover:text-zinc-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddTranscriptLine} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-zinc-400 uppercase mb-1">
                    Timestamp *
                  </label>
                  <input
                    type="text"
                    required
                    value={newTimestamp}
                    onChange={(e) => setNewTimestamp(e.target.value)}
                    placeholder="00:15:30"
                    className="w-full bg-zinc-950 border border-zinc-700 px-3 py-1.5 rounded text-zinc-100 focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] text-zinc-400 uppercase mb-1">
                    Dialogue Classification
                  </label>
                  <select
                    value={newIsQuote ? 'quote' : 'summary'}
                    onChange={(e) => setNewIsQuote(e.target.value === 'quote')}
                    className="w-full bg-zinc-950 border border-zinc-700 px-2 py-1.5 rounded text-zinc-200 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="quote">Direct Quote</option>
                    <option value="summary">Investigative Summary</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] text-zinc-400 uppercase mb-1">
                  Speaker Identifier *
                </label>
                <input
                  type="text"
                  required
                  value={newSpeaker}
                  onChange={(e) => setNewSpeaker(e.target.value)}
                  placeholder="e.g. DETECTIVE / WITNESS / DEFENDANT"
                  className="w-full bg-zinc-950 border border-zinc-700 px-3 py-1.5 rounded text-zinc-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[10px] text-zinc-400 uppercase mb-1">
                  Speaker Professional Role
                </label>
                <input
                  type="text"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                  placeholder="e.g. Forensic Examiner / Case Agent"
                  className="w-full bg-zinc-950 border border-zinc-700 px-3 py-1.5 rounded text-zinc-100 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-[10px] text-zinc-400 uppercase mb-1">
                  Spoken Dialogue / Testimony Transcript *
                </label>
                <textarea
                  rows={4}
                  required
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  placeholder="Enter the verbatim spoken words or documented witness account..."
                  className="w-full bg-zinc-950 border border-zinc-700 p-2.5 rounded text-zinc-200 focus:outline-none focus:border-emerald-500 font-mono text-xs leading-relaxed"
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-3 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-3 py-1.5 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={!newSpeaker.trim() || !newText.trim()}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-black font-bold rounded flex items-center space-x-1.5 disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>SAVE TO REEL</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
