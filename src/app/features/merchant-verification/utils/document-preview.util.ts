import { environment } from '../../../../environments/environment';

export interface PreviewableDocument {
  id?: string;
  previewUrl?: string;
  fileUrl?: string;
  fileName?: string;
  docNumber?: string;
  fileSize?: string;
}

const GATEWAY_ORIGIN = (() => {
  try {
    return new URL(environment.apiBaseUrl).origin;
  } catch {
    return 'https://api.nukkadnow.logixspire.tech';
  }
})();

/** Resolves stored relative server document paths (/api/v1/storage/...) against the live API Gateway origin. */
export function resolveMerchantDocumentUrl(doc?: PreviewableDocument | null): string {
  const raw = String(doc?.previewUrl || doc?.fileUrl || '').trim();
  if (!raw) return '';
  if (raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('data:') || raw.startsWith('blob:')) {
    return raw;
  }
  if (raw.startsWith('/api/v1/storage/')) {
    return `${GATEWAY_ORIGIN}${raw}`;
  }
  return '';
}

export function hasRealDocumentFile(doc?: PreviewableDocument | null): boolean {
  return resolveMerchantDocumentUrl(doc).length > 0;
}

export function isPdfDocument(doc?: PreviewableDocument | null): boolean {
  const candidate = `${doc?.fileName || ''} ${doc?.docNumber || ''} ${doc?.previewUrl || ''} ${doc?.fileUrl || ''}`.toLowerCase();
  return candidate.includes('.pdf') || candidate.startsWith('data:application/pdf');
}
