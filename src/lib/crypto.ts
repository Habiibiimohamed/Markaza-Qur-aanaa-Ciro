export function normalizePhoneForLookup(phone: string): string {
  return phone.replace(/[^0-9]/g, '');
}

export function generateApplicationNumber(): string {
  const year = new Date().getFullYear();
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  return `MQ-${year}-${suffix}`;
}

export async function computeAdmissionLookupKey(
  applicationNumber: string,
  parentPhone: string
): Promise<string> {
  const normalizedApp = applicationNumber.trim().toUpperCase();
  const normalizedPhone = normalizePhoneForLookup(parentPhone);
  const input = `${normalizedApp}:${normalizedPhone}`;
  const encoded = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function sanitizeExternalUrl(url: string): string {
  const trimmed = (url || '').trim();
  if (!trimmed || trimmed === '#') return '#';
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return '#';
}
