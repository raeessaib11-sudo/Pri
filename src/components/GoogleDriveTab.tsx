import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  Check,
  Download,
  FolderUp,
  HardDrive,
  Loader2,
  LogOut,
  Music,
  Play,
  RefreshCw,
  Save,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  clearCachedAccessToken,
  googleSignIn,
  googleSignOut,
  initGoogleAuth,
} from '../utils/googleAuth';
import {
  DriveApiError,
  deleteDriveFile,
  fetchDriveFileBlob,
  listDriveAudioFiles,
  uploadFileToDrive,
  type DriveAudioFile,
} from '../utils/googleDriveApi';
import { formatFileSize } from '../utils/formatters';

interface GoogleDriveTabProps {
  onImportDriveAudio: (file: DriveAudioFile, blob: Blob, playNow: boolean) => Promise<void>;
  onBuildBackupJson: () => string;
  onStatusNotice?: (msg: string) => void;
}

export const GoogleDriveTab: React.FC<GoogleDriveTabProps> = ({
  onImportDriveAudio,
  onBuildBackupJson,
  onStatusNotice,
}) => {
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [files, setFiles] = useState<DriveAudioFile[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [busyFileId, setBusyFileId] = useState<string | null>(null);
  const [savedFileIds, setSavedFileIds] = useState<Set<string>>(new Set());
  const [isUploading, setIsUploading] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [filePendingDelete, setFilePendingDelete] = useState<DriveAudioFile | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  const loadFiles = useCallback(async (accessToken: string, query?: string) => {
    setIsLoadingFiles(true);
    setApiError(null);
    try {
      const results = await listDriveAudioFiles(accessToken, query);
      setFiles(results);
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 401) {
        clearCachedAccessToken();
        setToken(null);
        setNeedsAuth(true);
        setAuthNotice('Your Google Drive session expired. Please sign in again to continue.');
      } else {
        setApiError(err instanceof Error ? err.message : 'Unable to load files from Google Drive.');
      }
    } finally {
      setIsLoadingFiles(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        void loadFiles(accessToken);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, [loadFiles]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthNotice(null);
    setApiError(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setToken(result.accessToken);
      setNeedsAuth(false);
      await loadFiles(result.accessToken);
    } catch (err) {
      setAuthNotice(
        err instanceof Error
          ? err.message
          : 'Sign-in was cancelled or blocked. Please allow pop-ups and try again.'
      );
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await googleSignOut();
    setUser(null);
    setToken(null);
    setFiles([]);
    setNeedsAuth(true);
    setApiError(null);
  };

  const handleDownloadOrPlay = async (file: DriveAudioFile, playNow: boolean) => {
    if (!token) return;
    setBusyFileId(file.id);
    setApiError(null);
    try {
      const blob = await fetchDriveFileBlob(token, file.id);
      await onImportDriveAudio(file, blob, playNow);
      setSavedFileIds((prev) => new Set(prev).add(file.id));
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 401) {
        clearCachedAccessToken();
        setToken(null);
        setNeedsAuth(true);
        setAuthNotice('Your Google Drive session expired. Please sign in again.');
      } else {
        setApiError(err instanceof Error ? err.message : 'Failed to download audio from Drive.');
      }
    } finally {
      setBusyFileId(null);
    }
  };

  const handleUploadSelectedFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    e.target.value = '';
    if (!selected || !token) return;

    setIsUploading(true);
    setApiError(null);
    try {
      await uploadFileToDrive(
        token,
        selected,
        selected.name,
        selected.type || 'audio/mpeg'
      );
      onStatusNotice?.(`Uploaded "${selected.name}" to Google Drive.`);
      await loadFiles(token, searchTerm);
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 401) {
        clearCachedAccessToken();
        setToken(null);
        setNeedsAuth(true);
        setAuthNotice('Your Google Drive session expired. Please sign in again.');
      } else {
        setApiError(err instanceof Error ? err.message : 'Upload to Google Drive failed.');
      }
    } finally {
      setIsUploading(false);
    }
  };

  const handleBackupPlaylists = async () => {
    if (!token) return;
    setIsBackingUp(true);
    setApiError(null);
    try {
      const jsonText = onBuildBackupJson();
      const blob = new Blob([jsonText], { type: 'application/json' });
      const dateTag = new Date().toISOString().slice(0, 10);
      const filename = `raees-player-backup-${dateTag}.json`;
      await uploadFileToDrive(token, blob, filename, 'application/json');
      onStatusNotice?.(`Saved "${filename}" backup to your Google Drive.`);
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 401) {
        clearCachedAccessToken();
        setToken(null);
        setNeedsAuth(true);
        setAuthNotice('Your Google Drive session expired. Please sign in again.');
      } else {
        setApiError(err instanceof Error ? err.message : 'Backup to Google Drive failed.');
      }
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!filePendingDelete || !token) return;
    setIsDeleting(true);
    setApiError(null);
    try {
      await deleteDriveFile(token, filePendingDelete.id);
      const deletedName = filePendingDelete.name;
      setFiles((prev) => prev.filter((f) => f.id !== filePendingDelete.id));
      setFilePendingDelete(null);
      onStatusNotice?.(`Deleted "${deletedName}" from Google Drive.`);
    } catch (err) {
      if (err instanceof DriveApiError && err.status === 401) {
        clearCachedAccessToken();
        setToken(null);
        setNeedsAuth(true);
        setAuthNotice('Your Google Drive session expired. Please sign in again.');
        setFilePendingDelete(null);
      } else {
        setApiError(err instanceof Error ? err.message : 'Could not delete file from Drive.');
      }
    } finally {
      setIsDeleting(false);
    }
  };

  if (isCheckingAuth) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-3 text-[var(--rp-muted)]">
        <Loader2 className="w-6 h-6 animate-spin text-[var(--rp-accent)]" />
        <span className="text-xs">Checking Google Drive connection...</span>
      </div>
    );
  }

  if (needsAuth) {
    return (
      <div className="max-w-lg mx-auto my-8 p-6 rounded-2xl bg-[var(--rp-surface)] border border-[var(--rp-border)] flex flex-col items-center text-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-[var(--rp-accent)]/15 border border-[var(--rp-accent)]/25 flex items-center justify-center">
          <HardDrive className="w-6 h-6 text-[var(--rp-accent)]" />
        </div>
        <div className="flex flex-col gap-1.5">
          <h2 className="text-lg font-display font-semibold text-[var(--rp-text)]">
            Connect Google Drive
          </h2>
          <p className="text-xs text-[var(--rp-muted)] leading-relaxed">
            Sign in to access your real Google Drive audio files. Browse and stream songs, save them to your Offline Downloaded library, upload music files, and back up your Raees Player playlists.
          </p>
        </div>

        {authNotice && (
          <div className="w-full p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2 text-left">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{authNotice}</span>
          </div>
        )}

        <button
          type="button"
          onClick={handleSignIn}
          disabled={isSigningIn}
          className="min-h-[44px] inline-flex items-center justify-center gap-3 px-5 py-2.5 rounded-full bg-white text-[#1f1f1f] border border-[#dadce0] hover:bg-[#f8f9fa] active:bg-[#f1f3f4] transition-colors font-medium text-sm shadow-sm disabled:opacity-60"
        >
          {isSigningIn ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#4285F4]" />
          ) : (
            <svg
              version="1.1"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 48 48"
              className="w-4 h-4 shrink-0"
              aria-hidden="true"
            >
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
              <path fill="none" d="M0 0h48v48H0z" />
            </svg>
          )}
          <span>{isSigningIn ? 'Signing in...' : 'Sign in with Google'}</span>
        </button>

        <p className="text-[11px] text-[var(--rp-muted)]">
          Your Google Drive access token is kept only in memory and cleared when you sign out.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 pb-6">
      {/* Header card */}
      <div className="p-4 rounded-2xl bg-[var(--rp-surface)] border border-[var(--rp-border)] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[var(--rp-accent)]/15 flex items-center justify-center shrink-0">
            <HardDrive className="w-5 h-5 text-[var(--rp-accent)]" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm font-display font-semibold text-[var(--rp-text)] truncate">
              Google Drive Music
            </h2>
            <p className="text-[11px] text-[var(--rp-muted)] truncate">
              Connected as {user?.email || user?.displayName || 'Google Account'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={uploadInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.flac,.m4a,.ogg,.aac,.opus"
            className="hidden"
            onChange={handleUploadSelectedFile}
          />
          <button
            type="button"
            onClick={() => uploadInputRef.current?.click()}
            disabled={isUploading}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] hover:opacity-90 disabled:opacity-60 transition-opacity"
          >
            {isUploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            Upload Audio
          </button>
          <button
            type="button"
            onClick={handleBackupPlaylists}
            disabled={isBackingUp}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--rp-surface-2)] text-[var(--rp-text)] border border-[var(--rp-border)] hover:border-[var(--rp-accent)] disabled:opacity-60 transition-colors"
          >
            {isBackingUp ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            Backup Playlists
          </button>
          <button
            type="button"
            onClick={() => token && void loadFiles(token, searchTerm)}
            disabled={isLoadingFiles}
            aria-label="Refresh Drive files"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl bg-[var(--rp-bg)] border border-[var(--rp-border)] text-[var(--rp-muted)] hover:text-[var(--rp-text)] transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isLoadingFiles ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--rp-bg)] border border-[var(--rp-border)] text-[var(--rp-muted)] hover:text-[var(--rp-text)] transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Search bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (token) void loadFiles(token, searchTerm);
        }}
        className="flex items-center gap-2"
      >
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-[var(--rp-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search audio files in your Google Drive..."
            className="w-full min-h-[40px] bg-[var(--rp-surface)] border border-[var(--rp-border)] rounded-xl pl-8 pr-3 py-2 text-xs text-[var(--rp-text)] placeholder:text-[var(--rp-muted)] focus:outline-none focus:border-[var(--rp-accent)]"
          />
        </div>
        <button
          type="submit"
          disabled={isLoadingFiles}
          className="min-h-[40px] px-4 rounded-xl text-xs font-medium bg-[var(--rp-surface-2)] text-[var(--rp-text)] border border-[var(--rp-border)] hover:border-[var(--rp-accent)] transition-colors"
        >
          Search
        </button>
      </form>

      {apiError && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {apiError}
          </span>
          <button
            type="button"
            onClick={() => token && void loadFiles(token, searchTerm)}
            className="px-3 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-100 font-medium transition-colors"
          >
            Retry
          </button>
        </div>
      )}

      {/* Content */}
      {isLoadingFiles ? (
        <div className="flex flex-col gap-2">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="h-16 rounded-xl bg-[var(--rp-surface)] border border-[var(--rp-border)] animate-pulse"
            />
          ))}
        </div>
      ) : files.length === 0 ? (
        <div className="p-10 rounded-2xl bg-[var(--rp-surface)] border border-[var(--rp-border)] flex flex-col items-center text-center gap-3">
          <FolderUp className="w-8 h-8 text-[var(--rp-muted)]" />
          <div className="flex flex-col gap-1">
            <h3 className="text-sm font-medium text-[var(--rp-text)]">
              No audio files found in Google Drive
            </h3>
            <p className="text-xs text-[var(--rp-muted)] max-w-sm">
              Upload MP3, FLAC, WAV, OGG, or M4A tracks to your Google Drive to stream and save them across your devices.
            </p>
          </div>
          <button
            type="button"
            onClick={() => uploadInputRef.current?.click()}
            className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] hover:opacity-90 transition-opacity"
          >
            <Upload className="w-4 h-4" />
            Upload Audio to Drive
          </button>
        </div>
      ) : (
        <div className="rounded-2xl bg-[var(--rp-surface)] border border-[var(--rp-border)] divide-y divide-[var(--rp-border)] overflow-hidden">
          {files.map((file) => {
            const isBusy = busyFileId === file.id;
            const isSaved = savedFileIds.has(file.id);
            const sizeBytes = file.size ? Number(file.size) : 0;
            const modDate = file.modifiedTime
              ? new Date(file.modifiedTime).toLocaleDateString()
              : '';
            return (
              <div
                key={file.id}
                className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--rp-surface-2)]/50 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-lg bg-[var(--rp-bg)] border border-[var(--rp-border)] flex items-center justify-center shrink-0">
                    <Music className="w-4 h-4 text-[var(--rp-accent)]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[var(--rp-text)] truncate">
                      {file.name}
                    </p>
                    <p className="text-[11px] text-[var(--rp-muted)] font-mono tabular-nums truncate">
                      {sizeBytes > 0 ? formatFileSize(sizeBytes) : file.mimeType}
                      {modDate ? ` · ${modDate}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleDownloadOrPlay(file, true)}
                    disabled={isBusy}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--rp-accent)] text-[var(--rp-accent-fg)] hover:opacity-90 disabled:opacity-60 transition-opacity"
                  >
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current" />
                    )}
                    Play
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDownloadOrPlay(file, false)}
                    disabled={isBusy}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--rp-bg)] border border-[var(--rp-border)] text-[var(--rp-text)] hover:border-[var(--rp-accent)] disabled:opacity-60 transition-colors"
                  >
                    {isSaved ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    {isSaved ? 'Saved' : 'Save Offline'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilePendingDelete(file)}
                    disabled={isBusy}
                    aria-label={`Delete ${file.name} from Google Drive`}
                    className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg bg-[var(--rp-bg)] border border-[var(--rp-border)] text-[var(--rp-muted)] hover:text-red-400 hover:border-red-500/40 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirmation modal for destructive Drive delete */}
      {filePendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[var(--rp-surface)] border border-[var(--rp-border)] p-5 flex flex-col gap-4 shadow-2xl">
            <div className="flex flex-col gap-1.5">
              <h3 className="text-sm font-display font-semibold text-[var(--rp-text)]">
                Delete file from Google Drive?
              </h3>
              <p className="text-xs text-[var(--rp-muted)] leading-relaxed">
                This will permanently remove <strong className="text-[var(--rp-text)]">{filePendingDelete.name}</strong> from your Google Drive. This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setFilePendingDelete(null)}
                disabled={isDeleting}
                className="min-h-[38px] px-4 py-1.5 rounded-xl text-xs font-medium bg-[var(--rp-surface-2)] text-[var(--rp-text)] hover:opacity-90 transition-opacity"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={isDeleting}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs font-medium bg-red-600 text-white hover:bg-red-500 disabled:opacity-60 transition-colors"
              >
                {isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
