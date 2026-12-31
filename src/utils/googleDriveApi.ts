export interface DriveAudioFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  webViewLink?: string;
}

export class DriveApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'DriveApiError';
    this.status = status;
  }
}

const DRIVE_API_BASE = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_BASE = 'https://www.googleapis.com/upload/drive/v3';

async function parseErrorMessage(res: Response): Promise<string> {
  try {
    const data = await res.json();
    return data?.error?.message || `Google Drive request failed (${res.status}).`;
  } catch {
    return `Google Drive request failed (${res.status}).`;
  }
}

export async function listDriveAudioFiles(
  accessToken: string,
  searchQuery?: string
): Promise<DriveAudioFile[]> {
  const audioFilter =
    "trashed = false and (mimeType contains 'audio/' or name contains '.mp3' or name contains '.wav' or name contains '.flac' or name contains '.m4a' or name contains '.ogg' or name contains '.aac' or name contains '.opus')";

  const safeSearch = (searchQuery || '').trim().replace(/'/g, "\\'");
  const q = safeSearch ? `(${audioFilter}) and name contains '${safeSearch}'` : audioFilter;

  const params = new URLSearchParams({
    q,
    pageSize: '100',
    orderBy: 'modifiedTime desc',
    fields: 'files(id,name,mimeType,size,modifiedTime,webViewLink)',
  });

  const res = await fetch(`${DRIVE_API_BASE}/files?${params.toString()}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new DriveApiError(await parseErrorMessage(res), res.status);
  }

  const data = await res.json();
  return Array.isArray(data.files) ? data.files : [];
}

export async function fetchDriveFileBlob(
  accessToken: string,
  fileId: string
): Promise<Blob> {
  const res = await fetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new DriveApiError(await parseErrorMessage(res), res.status);
  }

  return res.blob();
}

export async function uploadFileToDrive(
  accessToken: string,
  file: File | Blob,
  filename: string,
  mimeType: string
): Promise<DriveAudioFile> {
  const boundary = 'raees_player_drive_boundary_' + Date.now();
  const metadata = { name: filename, mimeType };

  const headerPart =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${mimeType}\r\n\r\n`;

  const footerPart = `\r\n--${boundary}--`;
  const body = new Blob([headerPart, file, footerPart], {
    type: `multipart/related; boundary=${boundary}`,
  });

  const res = await fetch(
    `${DRIVE_UPLOAD_BASE}/files?uploadType=multipart&fields=id,name,mimeType,size,modifiedTime,webViewLink`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );

  if (!res.ok) {
    throw new DriveApiError(await parseErrorMessage(res), res.status);
  }

  return res.json();
}

export async function deleteDriveFile(
  accessToken: string,
  fileId: string
): Promise<void> {
  const res = await fetch(`${DRIVE_API_BASE}/files/${encodeURIComponent(fileId)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new DriveApiError(await parseErrorMessage(res), res.status);
  }
}
