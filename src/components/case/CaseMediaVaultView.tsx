import React, { useState, useEffect } from 'react';
import {
  FileText,
  Image as ImageIcon,
  Search,
  X,
  Edit3,
  Save,
  CheckCircle,
  Upload,
  AlertCircle,
  ExternalLink,
  Archive,
  Sliders,
  GitBranch,
  Trash2,
  Plus,
} from 'lucide-react';
import { CaseFile, CaseMediaItem } from '../../types.ts';
import { RetroPdfViewer } from '../common/RetroPdfViewer.tsx';
import { RetroPhotoEditor } from '../common/RetroPhotoEditor.tsx';
import { GitHubBackupModal } from '../common/GitHubBackupModal.tsx';
import { PRESET_EXHIBIT_PLATES } from '../../data/exhibitImages.ts';
import {
  fetchAllMedia,
  uploadMediaFile,
  deleteCustomMedia,
  isPdfMedia,
  convertMediaToCaseMedia,
  MEDIA_UPDATED_EVENT,
} from '../../utils/mediaVault.ts';

interface CaseMediaVaultViewProps {
  caseData: CaseFile;
}

export const CaseMediaVaultView: React.FC<CaseMediaVaultViewProps> = ({ caseData }) => {
  const [mediaList, setMediaList] = useState<CaseMediaItem[]>([]);
  const [selectedMedia, setSelectedMedia] = useState<CaseMediaItem | null>(null);
  const [filterType, setFilterType] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Upload modal & quick drop state
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDesc, setUploadDesc] = useState('');
  const [uploadTranscript, setUploadTranscript] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDropActive, setIsDropActive] = useState(false);

  // Notes modal state
  const [isTranscriptModalOpen, setIsTranscriptModalOpen] = useState(false);
  const [transcriptDraft, setTranscriptDraft] = useState('');
  const [saveSuccessNotice, setSaveSuccessNotice] = useState(false);

  // Photo editor & GitHub backup modals
  const [editingPhotoMedia, setEditingPhotoMedia] = useState<CaseMediaItem | null>(null);
  const [isGitHubBackupOpen, setIsGitHubBackupOpen] = useState(false);

  // Populate document and image exhibits with case labels and uploaded assets
  const loadMedia = async () => {
    const list: CaseMediaItem[] = [];

    // 1. Explicit non-audio/non-video case media items if attached
    if (caseData.mediaItems && caseData.mediaItems.length > 0) {
      caseData.mediaItems
        .filter((m) => m.mediaType === 'document' || m.mediaType === 'image')
        .forEach((m) => {
          const customSaved = localStorage.getItem(`docket_exhibit_notes_${m.id}`);
          list.push({
            ...m,
            caseNumber: caseData.caseNumber,
            caseSlug: caseData.slug,
            transcript: customSaved || m.transcript,
          });
        });
    }

    // 4. Add image exhibits from evidence
    caseData.evidence.slice(0, 3).forEach((ev, idx) => {
      list.push({
        id: `media-img-${caseData.caseNumber}-${idx + 1}`,
        title: `FORENSIC DOCUMENT SCAN: ${ev.title.toUpperCase()}`,
        mediaType: 'image',
        url: ev.imageUrl || '',
        description: ev.description,
        source: `Exhibit ${ev.exhibitNumber || idx + 1} • Recovered by: ${ev.recoveredBy || 'Forensic Lab'}`,
        recoveredAt: ev.recoveredAt,
        classification: ev.classification,
        caseNumber: caseData.caseNumber,
        caseSlug: caseData.slug,
      });
    });

    // 5. Load uploaded document & image assets matching this case
    try {
      const uploaded = await fetchAllMedia(caseData.slug);
      const convertedUploaded = uploaded
        .filter((m) => {
          const mime = (m.mimeType || '').toLowerCase();
          return !mime.startsWith('audio/') && !mime.startsWith('video/');
        })
        .map((m) => convertMediaToCaseMedia(m));
      const combined = [...convertedUploaded, ...list];
      setMediaList(combined);
      if (combined.length > 0) {
        setSelectedMedia((prev) => prev ? (combined.find((c) => c.id === prev.id) || combined[0]) : combined[0]);
      }
    } catch (err) {
      console.warn('Failed to fetch case documents:', err);
      setMediaList(list);
      if (list.length > 0 && !selectedMedia) {
        setSelectedMedia(list[0]);
      }
    }
  };

  useEffect(() => {
    loadMedia();

    const handleUpdate = () => {
      loadMedia();
    };
    window.addEventListener(MEDIA_UPDATED_EVENT, handleUpdate);
    return () => window.removeEventListener(MEDIA_UPDATED_EVENT, handleUpdate);
  }, [caseData.slug]);

  // Quick drag & drop direct file upload onto vault
  const handleQuickDropFiles = async (files: FileList | File[]) => {
    const list = Array.from(files);
    if (list.length === 0) return;
    setIsUploading(true);
    setUploadError(null);
    let lastAdded: CaseMediaItem | null = null;
    try {
      for (const file of list) {
        const cleanTitle =
          list.length === 1 && uploadTitle.trim()
            ? uploadTitle.trim()
            : file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
        const saved = await uploadMediaFile(file, {
          caseSlug: caseData.slug,
          caseNumber: caseData.caseNumber,
          title: cleanTitle,
          description: uploadDesc.trim() || undefined,
          transcript: uploadTranscript.trim() || undefined,
        });
        lastAdded = convertMediaToCaseMedia(saved);
      }
      await loadMedia();
      if (lastAdded) setSelectedMedia(lastAdded);
    } catch (err: any) {
      setUploadError(err?.message || 'Failed to upload exhibit file.');
    } finally {
      setIsUploading(false);
    }
  };

  // Handle upload modal submit
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUploading(true);
    setUploadError(null);

    try {
      let lastConverted: CaseMediaItem | null = null;
      if (uploadFiles.length === 0) throw new Error('Please choose at least one PDF or image file.');
      for (const f of uploadFiles) {
        const itemTitle =
          uploadFiles.length === 1 && uploadTitle.trim()
            ? uploadTitle.trim()
            : f.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');
        const saved = await uploadMediaFile(f, {
          caseSlug: caseData.slug,
          caseNumber: caseData.caseNumber,
          title: itemTitle,
          description: uploadDesc.trim() || undefined,
          transcript: uploadTranscript.trim() || undefined,
        });
        lastConverted = convertMediaToCaseMedia(saved);
      }

      setIsUploadModalOpen(false);
      setUploadFiles([]);
      setUploadTitle('');
      setUploadDesc('');
      setUploadTranscript('');

      await loadMedia();
      if (lastConverted) setSelectedMedia(lastConverted);
    } catch (err: any) {
      setUploadError(err.message || 'Failed to add file.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSelectMedia = (m: CaseMediaItem) => {
    setSelectedMedia(m);
  };

  const handleOpenTranscriptModal = () => {
    if (selectedMedia) {
      setTranscriptDraft(selectedMedia.transcript || '');
      setIsTranscriptModalOpen(true);
    }
  };

  const handleSaveTranscript = () => {
    if (!selectedMedia) return;

    localStorage.setItem(`docket_exhibit_notes_${selectedMedia.id}`, transcriptDraft);
    const updated = { ...selectedMedia, transcript: transcriptDraft };
    setSelectedMedia(updated);
    setMediaList((prev) => prev.map((item) => (item.id === selectedMedia.id ? updated : item)));

    setSaveSuccessNotice(true);
    setTimeout(() => {
      setSaveSuccessNotice(false);
      setIsTranscriptModalOpen(false);
    }, 900);
  };

  const isExternalCatalogEntry = (m: CaseMediaItem) =>
    Boolean(m.externalUrl && !m.url && m.mediaType === 'document');

  const filteredMedia = mediaList.filter((m) => {
    if (filterType === 'document' && !isPdfMedia(m) && m.mediaType !== 'document') return false;
    if (filterType === 'image' && (isPdfMedia(m) || m.mediaType === 'document')) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      return (
        m.title.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q) ||
        m.source.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header Bar with Case-Wise Label */}
      <div className="retro-window p-4 flex flex-wrap items-center justify-between gap-4 bg-[#080b0e]">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-amber-950/60 border border-amber-800 text-amber-400">
            <Archive className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="font-pixel text-[10px] text-amber-500 uppercase font-bold">
                DOCUMENT &amp; EXHIBIT REPOSITORY
              </span>
              <span className="retro-stamp text-[8px] py-0 px-1.5 text-emerald-400 border-emerald-700">
                CASE {caseData.caseNumber}
              </span>
              <span className="text-zinc-500 text-[10px] font-mono">
                {mediaList.length} ASSETS CATALOGED
              </span>
            </div>
            <h3 className="text-base font-bold font-editorial text-zinc-100">
              {caseData.caseNumber} // {caseData.title} Exhibit Vault
            </h3>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial min-w-[140px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              placeholder="Search files..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full sm:w-auto bg-black/70 border border-zinc-800 text-xs font-tech text-zinc-200 pl-8 pr-3 py-1.5 rounded focus:border-amber-600 focus:outline-none"
            />
          </div>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="w-full sm:w-auto bg-black/70 border border-zinc-800 text-xs font-tech text-zinc-300 px-2.5 py-1.5 rounded focus:border-amber-600 focus:outline-none"
          >
            <option value="all">ALL EXHIBITS ({mediaList.length})</option>
            <option value="document">PDF &amp; Archival Documents</option>
            <option value="image">Photographs / Scans</option>
          </select>

          <button
            type="button"
            onClick={() => {
              setIsUploadModalOpen(true);
            }}
            className="retro-btn text-xs px-3 py-1.5 flex items-center space-x-1.5 border-red-700 text-red-300 hover:bg-red-950/60"
            title="Upload PDF documents or exhibit photographs"
          >
            <Upload className="w-3.5 h-3.5 text-red-400" />
            <span>+ ADD PDF / PHOTO</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsGitHubBackupOpen(true);
            }}
            className="retro-btn text-xs px-3 py-1.5 flex items-center space-x-1.5 border-emerald-700 text-emerald-300 hover:bg-emerald-950/60"
            title="Back up photos & archive files to GitHub using your Personal Access Token"
          >
            <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
            <span>GITHUB BACKUP</span>
          </button>
        </div>
      </div>

      {/* Instant Drag-and-Drop Strip for PDFs & Images */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDropActive(true);
        }}
        onDragLeave={() => setIsDropActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDropActive(false);
          if (e.dataTransfer.files?.length) {
            handleQuickDropFiles(e.dataTransfer.files);
          }
        }}
        className={`p-3 rounded border-2 border-dashed flex flex-wrap items-center justify-between gap-3 text-xs font-mono transition-colors ${
          isDropActive
            ? 'border-emerald-400 bg-emerald-950/40 text-emerald-200'
            : 'border-zinc-800 bg-black/40 text-zinc-400'
        }`}
      >
        <div className="flex items-center space-x-2.5">
          <FileText className="w-4 h-4 text-red-400 shrink-0" />
          <span>
            <strong className="text-zinc-200">Quick Drop:</strong> Drag &amp; drop PDF documents or image scans right here to log them into this case.
          </span>
        </div>
      </div>

      {/* Main View Area: Selector list on left, Active Player/Viewer on right */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Media Asset List */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-pixel text-[10px] text-zinc-500 uppercase tracking-widest block mb-1">
              CATALOGED EVIDENCE SPOOLS
            </span>
            <span className="text-[10px] font-mono text-amber-500 font-bold">
              CASE {caseData.caseNumber}
            </span>
          </div>
          <div className="space-y-2 max-h-[260px] md:max-h-[580px] overflow-y-auto pr-1">
            {filteredMedia.map((m) => {
              const isSelected = selectedMedia?.id === m.id;
              const isPdf = isPdfMedia(m);
              const isDocRecord = m.mediaType === 'document' && !isPdf;
              const isExternalCatalog = isExternalCatalogEntry(m);

              return (
                <div
                  key={m.id}
                  onClick={() => handleSelectMedia(m)}
                  className={`p-3 rounded border font-mono text-xs cursor-pointer transition-all flex flex-col space-y-1.5 ${
                    isSelected
                      ? 'bg-zinc-800 border-amber-500 text-zinc-100 font-bold shadow-[0_0_12px_rgba(251,191,36,0.2)]'
                      : 'bg-[#090b0e] border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px]">
                    <span
                      className={`uppercase font-pixel flex items-center ${
                        isPdf || isDocRecord ? 'text-red-400' : 'text-indigo-400'
                      }`}
                    >
                      {isPdf || isDocRecord ? (
                        <FileText className="w-3 h-3 mr-1 text-red-400" />
                      ) : (
                        <ImageIcon className="w-3 h-3 mr-1 text-indigo-400" />
                      )}
                      {isPdf
                        ? 'PDF DOCUMENT'
                        : isDocRecord
                        ? 'ARCHIVAL RECORD'
                        : m.mediaType}
                    </span>
                    <span className="px-1.5 py-0.2 bg-zinc-900 border border-zinc-700 text-zinc-400 rounded text-[9px]">
                      {m.caseNumber || caseData.caseNumber}
                    </span>
                  </div>

                  <h5 className="font-bold text-xs text-zinc-100 line-clamp-1 font-editorial">
                    {m.title}
                  </h5>

                  <p className="text-[10px] text-zinc-400 line-clamp-2 leading-relaxed">
                    {m.description}
                  </p>

                  <div className="flex items-center justify-between pt-1">
                    {isPdf ? (
                      <span className="text-[9px] text-red-400 font-pixel flex items-center">
                        <FileText className="w-2.5 h-2.5 mr-0.5" /> PDF VIEWER READY
                      </span>
                    ) : isExternalCatalog ? (
                      <span className="text-[9px] text-amber-400 font-pixel flex items-center">
                        <ExternalLink className="w-2.5 h-2.5 mr-1" /> SOURCE ARCHIVE LINK
                      </span>
                    ) : (
                      <span className="text-[9px] text-zinc-500 font-pixel">EXHIBIT SCAN</span>
                    )}

                    {m.transcript && (
                      <span className="flex items-center space-x-1 text-[9px] text-amber-400 font-mono">
                        <FileText className="w-2.5 h-2.5" />
                        <span>TRANSCRIPT</span>
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Active Media File Viewer */}
        <div className="md:col-span-2 retro-window p-5 sm:p-6 bg-[#07090b] border-2 border-zinc-700 flex flex-col justify-between space-y-4">
          {selectedMedia ? (
            <>
              {/* Media Title & Classification */}
              <div className="border-b border-zinc-800 pb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="retro-stamp text-[8px] py-0 px-2 text-red-400 border-red-700">
                      {selectedMedia.classification || 'OFFICIAL EVIDENCE EXHIBIT'}
                    </span>
                    <span className="px-2 py-0.5 bg-amber-950/80 border border-amber-700/80 text-amber-300 font-pixel text-[9px]">
                      CASE {selectedMedia.caseNumber || caseData.caseNumber}
                    </span>
                  </div>
                  <h4 className="text-lg font-bold font-editorial text-zinc-100">
                    {selectedMedia.title}
                  </h4>
                </div>
                <div className="flex items-center space-x-3 text-xs font-tech text-zinc-400 text-right">
                  <div>
                    <div>DATE: {selectedMedia.recoveredAt || caseData.year}</div>
                    <div>CASE: {caseData.caseNumber} ({caseData.title})</div>
                  </div>
                  {selectedMedia.id.startsWith('media-') && (
                    <button
                      type="button"
                      onClick={async () => {
                        await deleteCustomMedia(selectedMedia.id);
                        setSelectedMedia(null);
                        await loadMedia();
                      }}
                      className="retro-btn px-2 py-1 text-red-400 border-red-900 hover:bg-red-950/60"
                      title="Delete this uploaded media item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* PDF DOCUMENT VIEWER */}
              {isPdfMedia(selectedMedia) && selectedMedia.url ? (
                <div className="space-y-4 font-mono text-xs">
                  <RetroPdfViewer
                    key={selectedMedia.id}
                    url={selectedMedia.url}
                    title={selectedMedia.title}
                    caseNumber={selectedMedia.caseNumber || caseData.caseNumber}
                    classification={selectedMedia.classification}
                    date={selectedMedia.recoveredAt}
                    description={selectedMedia.description}
                    transcript={selectedMedia.transcript}
                  />

                  <div className="p-3.5 bg-black/60 border border-zinc-800 rounded space-y-1">
                    <span className="font-pixel text-[10px] text-zinc-400 uppercase block">
                      Document Metadata &amp; Chain of Custody
                    </span>
                    <p className="text-zinc-300 font-tech text-xs leading-relaxed">
                      {selectedMedia.description}
                    </p>
                    <div className="text-[10px] font-pixel text-zinc-500 pt-1 border-t border-zinc-900">
                      SOURCE: {selectedMedia.source}
                    </div>
                  </div>
                </div>
              ) : isExternalCatalogEntry(selectedMedia) ? (
                /* EXTERNAL ARCHIVAL CATALOGUE / SOURCE RECORD VIEW */
                <div className="space-y-4 font-mono text-xs">
                  <div className="bg-black/85 border border-zinc-800 rounded p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                      <div className="flex items-center space-x-2 text-amber-400 font-pixel text-[11px]">
                        <Archive className="w-4 h-4 text-amber-400" />
                        <span>ARCHIVAL DOCUMENTARY &amp; AGENCY RECORD</span>
                      </div>
                      <span className="px-2 py-0.5 bg-zinc-900 border border-zinc-700 text-zinc-300 font-mono text-[10px]">
                        {selectedMedia.recoveredAt || caseData.year}
                      </span>
                    </div>

                    <p className="text-zinc-200 font-tech text-sm leading-relaxed">
                      {selectedMedia.description}
                    </p>

                    <div className="p-3 bg-zinc-950/90 border border-zinc-800 rounded text-[11px] text-zinc-400 space-y-1">
                      <div className="text-zinc-300 font-bold uppercase font-pixel text-[10px]">
                        Source Classification &amp; Provenance
                      </div>
                      <div>{selectedMedia.source}</div>
                      <div className="text-zinc-500 pt-1">
                        Archival Reference Note: This dossier indexes external source pages directly and does not reproduce copyrighted third-party broadcasts inline.
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <a
                        href={selectedMedia.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="retro-btn retro-btn-amber text-xs px-4 py-2 inline-flex items-center space-x-2"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>OPEN EXTERNAL SOURCE ARCHIVE</span>
                      </a>

                      {selectedMedia.id === 'jb-doc-001' && (
                        <a
                          href="https://bouldercolorado.gov/jonbenet-ramsey-homicide"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="retro-btn text-xs px-3.5 py-2 inline-flex items-center space-x-2 border-zinc-700 text-zinc-200 hover:border-amber-600"
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-amber-400" />
                          <span>BOULDER POLICE CASE PAGE</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                /* IMAGE / SCAN VIEW */
                <div className="space-y-4 font-mono text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-zinc-950 border border-zinc-800 px-3 py-2 rounded">
                    <span className="text-[11px] text-zinc-400">
                      Forensic Photo &amp; Exhibit Plate Darkroom
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPhotoMedia(selectedMedia);
                      }}
                      className="retro-btn retro-btn-amber text-xs px-3 py-1 flex items-center space-x-1.5"
                    >
                      <Sliders className="w-3.5 h-3.5" />
                      <span>EDIT PHOTO</span>
                    </button>
                  </div>

                  <div className="min-h-[260px] max-h-[360px] bg-black/90 border border-zinc-800 rounded flex items-center justify-center p-4 relative overflow-hidden">
                    {selectedMedia.url ? (
                      <img
                        src={selectedMedia.url}
                        alt={selectedMedia.title}
                        className="max-h-full max-w-full object-contain"
                      />
                    ) : (
                      <div className="text-center space-y-2 text-zinc-500">
                        <ImageIcon className="w-12 h-12 mx-auto opacity-30 text-zinc-400" />
                        <div className="font-pixel text-xs text-zinc-400">
                          SCANNED FORENSIC DOCUMENT ARCHIVE
                        </div>
                        <p className="text-[11px] font-tech text-zinc-500 max-w-sm">
                          Click EDIT PHOTO above to customize an archival plate or upload and edit your own photograph.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="p-3.5 bg-black/60 border border-zinc-800 rounded space-y-1">
                    <span className="font-pixel text-[10px] text-zinc-400 uppercase block">
                      Exhibit Metadata &amp; Chain of Custody
                    </span>
                    <p className="text-zinc-300 font-tech text-xs leading-relaxed">
                      {selectedMedia.description}
                    </p>
                    <div className="text-[10px] font-pixel text-zinc-500 pt-1 border-t border-zinc-900">
                      SOURCE: {selectedMedia.source}
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-20 text-zinc-500 font-mono text-xs">
              No media asset selected.
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Transcript Modal */}
      {isTranscriptModalOpen && selectedMedia && (
        <div className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-2xl w-full bg-[#0d1117] border-2 border-amber-600 rounded-lg p-5 shadow-2xl space-y-4 font-mono text-xs animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
              <div className="flex items-center space-x-2 text-amber-400 font-bold">
                <FileText className="w-4 h-4 text-amber-400" />
                <span>ATTACH TRANSCRIPT / NOTES // CASE {caseData.caseNumber}</span>
              </div>
              <button
                onClick={() => setIsTranscriptModalOpen(false)}
                className="text-zinc-500 hover:text-zinc-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1">
              <div className="text-zinc-400 text-xs">
                Asset: <span className="text-zinc-200 font-bold">{selectedMedia.title}</span>
              </div>
              <p className="text-[11px] text-zinc-500">
                Transcribe contemporaneous speech, interrogator exchanges, witness testimonies, or radio transmissions:
              </p>
            </div>

            <textarea
              rows={9}
              value={transcriptDraft}
              onChange={(e) => setTranscriptDraft(e.target.value)}
              placeholder="[00:00] DISPATCH: Boulder Police emergency dispatch...&#10;[00:14] WITNESS: We found a note on the back staircase..."
              className="w-full bg-black/80 border border-zinc-700 rounded p-3 text-xs text-zinc-200 font-mono focus:border-amber-500 focus:outline-none"
            />

            {saveSuccessNotice && (
              <div className="p-2 bg-emerald-950/80 border border-emerald-600 text-emerald-300 rounded flex items-center space-x-2 text-xs">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                <span>Transcript saved and cached to local archive!</span>
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-zinc-800">
              <span className="text-[10px] text-zinc-500 font-mono">
                {transcriptDraft.length} characters
              </span>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={() => setIsTranscriptModalOpen(false)}
                  className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-zinc-200 rounded border border-zinc-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveTranscript}
                  className="px-4 py-1.5 bg-amber-600 hover:bg-amber-500 text-black font-bold rounded flex items-center space-x-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Transcript</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Upload PDF / Photo Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-[9999] bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="retro-window max-w-lg w-full p-6 text-zinc-300 space-y-4 shadow-2xl bg-[#080b0f] border-2 border-red-700">
            <div className="retro-window-header active flex items-center justify-between p-2 bg-zinc-900 border-b border-zinc-700">
              <div className="flex items-center space-x-2 text-xs font-pixel text-red-400">
                <Upload className="w-4 h-4" />
                <span>ADD PDF OR PHOTO // {caseData.caseNumber}</span>
              </div>
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="retro-btn text-xs px-2 py-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4 font-mono text-xs">
              {uploadError && (
                <div className="p-2.5 bg-red-950/80 border border-red-600 text-red-300 rounded text-xs flex items-center space-x-2">
                  <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{uploadError}</span>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-pixel text-zinc-400 block uppercase">
                  Choose 1 or more PDF / Image Files:
                </label>
                <input
                  type="file"
                  multiple
                  required
                  accept="image/*,.pdf,application/pdf"
                  onChange={(e) => {
                    const picked = Array.from(e.target.files || []);
                    setUploadFiles(picked);
                    if (picked.length === 1 && !uploadTitle) {
                      setUploadTitle(picked[0].name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' '));
                    }
                  }}
                  className="w-full bg-zinc-950 border border-zinc-800 p-2 rounded text-zinc-200 file:mr-3 file:py-1 file:px-3 file:border-0 file:text-xs file:font-mono file:bg-red-950 file:text-red-300 hover:file:bg-red-900"
                />
                {uploadFiles.length > 1 && (
                  <span className="text-[10px] text-emerald-400 block">
                    {uploadFiles.length} files selected — original filenames will be used as titles.
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-pixel text-zinc-400 block uppercase">
                  Exhibit Label / Title:
                </label>
                <input
                  type="text"
                  required={uploadFiles.length <= 1}
                  placeholder="e.g. Court Filing / Evidence Scan"
                  value={uploadTitle}
                  onChange={(e) => setUploadTitle(e.target.value)}
                  className="w-full bg-black/80 border border-zinc-800 p-2 rounded text-zinc-200 focus:border-red-600 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-pixel text-zinc-400 block uppercase">
                  Context &amp; Provenance:
                </label>
                <textarea
                  rows={2}
                  placeholder="Source, filing date, or legal context..."
                  value={uploadDesc}
                  onChange={(e) => setUploadDesc(e.target.value)}
                  className="w-full bg-black/80 border border-zinc-800 p-2 rounded text-zinc-200 focus:border-red-600 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-pixel text-amber-400 block uppercase">
                  Document Notes (Optional):
                </label>
                <textarea
                  rows={2}
                  placeholder="Optional archival summary or excerpt notes..."
                  value={uploadTranscript}
                  onChange={(e) => setUploadTranscript(e.target.value)}
                  className="w-full bg-black/80 border border-zinc-800 p-2 rounded text-zinc-200 focus:border-red-600 focus:outline-none"
                />
              </div>

              <div className="pt-2 border-t border-zinc-800 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setIsUploadModalOpen(false)}
                  className="retro-btn text-xs px-3 py-1.5"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={isUploading || uploadFiles.length === 0}
                  className="retro-btn retro-btn-green text-xs px-4 py-1.5 flex items-center space-x-1.5 disabled:opacity-50 font-bold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isUploading ? 'SAVING...' : 'ADD TO CASE'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Photo Editor Modal */}
      {editingPhotoMedia && (
        <RetroPhotoEditor
          isOpen={Boolean(editingPhotoMedia)}
          imageUrl={editingPhotoMedia.url || PRESET_EXHIBIT_PLATES[0].url}
          initialTitle={editingPhotoMedia.title}
          initialDescription={editingPhotoMedia.description}
          caseSlug={caseData.slug}
          caseNumber={caseData.caseNumber}
          onClose={() => setEditingPhotoMedia(null)}
          onSaved={async (saved) => {
            await loadMedia();
            setSelectedMedia(convertMediaToCaseMedia(saved));
          }}
          onOpenGitHubBackup={() => setIsGitHubBackupOpen(true)}
        />
      )}

      {/* GitHub Direct Token Backup Modal */}
      <GitHubBackupModal
        isOpen={isGitHubBackupOpen}
        onClose={() => setIsGitHubBackupOpen(false)}
        defaultCommitMessage={`302 Docket: Backup ${caseData.caseNumber} media vault photos`}
      />
    </div>
  );
};
