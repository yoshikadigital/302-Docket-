import React, { useState, useEffect } from 'react';
import {
  Folder,
  Terminal,
  FileText,
  Lock,
  Tv,
  Eye,
  EyeOff,
  Shield,
  HelpCircle,
  Database,
  Bookmark,
  Cpu,
  GitBranch,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { useArchive } from '../../context/ArchiveContext.tsx';
import { useSiteCustomization } from '../../context/SiteCustomizationContext.tsx';
import type { StudioTab } from '../common/CustomizeStudioModal.tsx';

interface RetroOSDesktopProps {
  currentView: string;
  onNavigate: (view: string, caseSlug?: string) => void;
  onOpenLogin: () => void;
  onOpenMethodology: () => void;
  crtEnabled: boolean;
  onToggleCrt: () => void;
  onOpenSearch: () => void;
  onOpenGitHubBackup?: () => void;
  onOpenStudio?: (tab?: StudioTab) => void;
}

export const RetroOSDesktop: React.FC<RetroOSDesktopProps> = ({
  currentView,
  onNavigate,
  onOpenLogin,
  onOpenMethodology,
  crtEnabled,
  onToggleCrt,
  onOpenSearch,
  onOpenGitHubBackup,
  onOpenStudio,
}) => {
  const { user, isAuthenticated, logout } = useAuth();
  const { bookmarks, revealRedactions, setRevealRedactions } = useArchive();
  const { customization } = useSiteCustomization();
  const [timeStr, setTimeStr] = useState('');
  const [startMenuOpen, setStartMenuOpen] = useState(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleIconClick = (action: () => void) => {
    action();
  };

  return (
    <div className="shrink-0">
      {/* Desktop Quick-Launch Icons Bar */}
      <div className="bg-[#0e1115] border-b border-[#2d333b] px-2.5 sm:px-4 py-1.5 sm:py-2 flex items-center justify-between gap-2 sm:gap-3 text-xs font-tech text-zinc-300">
        <div className="flex items-center space-x-2 min-w-0 shrink">
          <div
            onDoubleClick={() => handleIconClick(onOpenLogin)}
            title={customization.headerBadge}
            className="px-2 py-0.5 bg-red-950 border border-red-800 text-red-300 font-pixel text-[9px] sm:text-[10px] tracking-wider uppercase cursor-pointer truncate max-w-[140px] sm:max-w-none"
          >
            {customization.headerBadge || 'THE 302 DOCKET // OS v4.19'}
          </div>
          <span className="hidden sm:inline text-zinc-600">|</span>
          <span
            style={{ color: customization.accentColor }}
            className="font-mono text-[11px] hidden sm:inline drop-shadow-[0_0_6px_rgba(74,222,128,0.45)]"
          >
            &gt; {customization.tagline || 'EVERY CASE LEAVES A PAPER TRAIL.'}
          </span>
        </div>

        {/* Action icons */}
        <div className="flex items-center space-x-1.5 sm:space-x-4 overflow-x-auto mobile-scroll-tabs shrink-0 max-w-[65%] sm:max-w-none">
          <button
            onClick={() => handleIconClick(() => onNavigate('home'))}
            className={`px-2.5 py-1 text-xs font-tech flex items-center space-x-1 border ${
              currentView === 'home'
                ? 'bg-zinc-800 border-zinc-600 text-phosphor'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Folder className="w-3.5 h-3.5" />
            <span className="hidden md:inline">CASES.EXE</span>
          </button>

          <button
            onClick={() => handleIconClick(onOpenSearch)}
            className="px-2.5 py-1 text-xs font-tech flex items-center space-x-1 bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200"
          >
            <Terminal className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden md:inline">TERMINAL_SEARCH</span>
          </button>

          <button
            onClick={() => handleIconClick(() => onNavigate('bookmarks'))}
            className={`px-2.5 py-1 text-xs font-tech flex items-center space-x-1 border ${
              currentView === 'bookmarks'
                ? 'bg-zinc-800 border-zinc-600 text-amber-400'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden md:inline">SAVED_FILES</span>
            {bookmarks.length > 0 && (
              <span className="px-1 bg-amber-500/20 text-amber-400 text-[10px] font-pixel border border-amber-500/40">
                {bookmarks.length}
              </span>
            )}
          </button>

          <button
            onClick={() => handleIconClick(onOpenMethodology)}
            className="px-2.5 py-1 text-xs font-tech flex items-center space-x-1 bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-zinc-200"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span className="hidden md:inline">ETHICS.TXT</span>
          </button>

          {onOpenStudio && (
            <button
              onClick={() => handleIconClick(() => onOpenStudio('add_media'))}
              className="px-2.5 py-1 text-xs font-tech flex items-center space-x-1 bg-amber-950/60 border border-amber-600/80 text-amber-200 hover:bg-amber-900/60 hover:text-white font-bold"
              title="Upload PDF documents & images or customize colors, fonts, title, and wallpaper"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">CUSTOMIZE &amp; FILES</span>
            </button>
          )}

          {onOpenGitHubBackup && (
            <button
              onClick={() => handleIconClick(onOpenGitHubBackup)}
              className="px-2.5 py-1 text-xs font-tech flex items-center space-x-1 bg-emerald-950/60 border border-emerald-700/80 text-emerald-300 hover:bg-emerald-900/60 hover:text-emerald-100"
              title="Back up photos & archive data to GitHub using your Personal Access Token"
            >
              <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">GITHUB BACKUP</span>
            </button>
          )}

          {/* Mobile Redaction Toggle (since bottom floating bar hides on mobile home taskbar) */}
          <button
            type="button"
            onClick={() => setRevealRedactions((prev) => !prev)}
            className={`sm:hidden px-2 py-1 text-xs font-tech flex items-center shrink-0 border ${
              revealRedactions
                ? 'bg-red-950/60 border-red-700 text-red-300'
                : 'bg-zinc-900 border-zinc-800 text-zinc-400'
            }`}
            title="Toggle redacted classified documents"
            aria-label="Toggle redactions"
          >
            {revealRedactions ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>

          {/* Authenticated Investigator Status */}
          {isAuthenticated && (
            <button
              onClick={() => handleIconClick(() => onNavigate('admin'))}
              className={`px-2.5 py-1 text-xs font-tech flex items-center space-x-1 shrink-0 border ${
                currentView === 'admin'
                  ? 'bg-red-950 border-red-700 text-red-200 font-bold'
                  : 'bg-zinc-900 border-zinc-700 text-red-400 hover:bg-zinc-800'
              }`}
            >
              <Shield className="w-3.5 h-3.5 text-red-400" />
              <span className="hidden sm:inline">CLEARANCE: {user?.username}</span>
            </button>
          )}
        </div>
      </div>

      {/* Floating retro CRT/redaction toggles toolbar */}
      <div
        className={`fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-2.5 sm:right-4 z-50 items-center space-x-1.5 sm:space-x-2 bg-zinc-950/90 border border-zinc-700 p-1 sm:p-1.5 shadow-2xl rounded-xs text-xs font-tech max-w-[calc(100vw-1.25rem)] ${
          currentView === 'home' ? 'hidden sm:flex' : 'flex'
        }`}
      >
        {/* CRT Scanlines Toggle */}
        <button
          onClick={() => {
            onToggleCrt();
          }}
          className={`px-2 py-1 flex items-center space-x-1 cursor-pointer transition-colors ${
            crtEnabled ? 'text-amber-400' : 'text-zinc-500 hover:text-zinc-300'
          }`}
          title="Toggle CRT monitor scanline simulation"
        >
          <Tv className="w-3.5 h-3.5" />
          <span className="text-[10px] font-pixel">CRT: {crtEnabled ? 'ON' : 'OFF'}</span>
        </button>

        <span className="text-zinc-700">|</span>

        {/* Redaction Toggle */}
        <button
          onClick={() => {
            setRevealRedactions((prev) => !prev);
          }}
          className={`px-2 py-1 flex items-center space-x-1 cursor-pointer transition-colors ${
            revealRedactions ? 'text-red-400' : 'text-zinc-500 hover:text-zinc-300'
          }`}
          title="Toggle redacted classified documents"
        >
          {revealRedactions ? (
            <>
              <Eye className="w-3.5 h-3.5" />
              <span className="text-[10px] font-pixel">REDACTIONS: REVEALED</span>
            </>
          ) : (
            <>
              <EyeOff className="w-3.5 h-3.5" />
              <span className="text-[10px] font-pixel">REDACTED</span>
            </>
          )}
        </button>

        <span className="hidden sm:inline text-zinc-700">|</span>

        {/* Digital Clock */}
        <div className="hidden sm:flex text-[11px] font-mono text-zinc-400 px-1.5 items-center">
          <Cpu className="w-3 h-3 mr-1 text-zinc-600" />
          <span>{timeStr}</span>
        </div>
      </div>
    </div>
  );
};
