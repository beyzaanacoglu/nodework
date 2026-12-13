import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { OCRBusinessCardResult } from '../types/models';

const OCR_SPACE_ENDPOINT = 'https://api.ocr.space/parse/image';

export function isOCRConfigured(): boolean {
  const key = process.env.EXPO_PUBLIC_OCR_SPACE_API_KEY ?? '';
  return Boolean(key && !key.startsWith('your_'));
}

/**
 * Launches the camera to photograph a business card or event name badge.
 */
export async function captureBusinessCardImage(): Promise<string | null> {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Camera permission is required to scan business cards.');
  }

  const result = await ImagePicker.launchCameraAsync({
    mediaTypes: ['images'],
    quality: 0.75,
    allowsEditing: true,
  });

  if (result.canceled || !result.assets?.[0]?.uri) {
    return null;
  }
  return result.assets[0].uri;
}

/**
 * Lets the user pick an existing business card photo from the gallery.
 */
export async function pickBusinessCardImage(): Promise<string | null> {
  const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (status !== 'granted') {
    throw new Error('Photo library permission is required to select a business card image.');
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    quality: 0.75,
    allowsEditing: true,
  });

  if (result.canceled || !result.assets?.[0]?.uri) {
    return null;
  }
  return result.assets[0].uri;
}

/**
 * Sends a business card / badge image to OCR.space API and parses out structured fields
 * (fullName, title, company, email, phone, linkedinUrl, website).
 */
export async function scanBusinessCardWithOCR(
  imageUri: string
): Promise<OCRBusinessCardResult> {
  const apiKey = process.env.EXPO_PUBLIC_OCR_SPACE_API_KEY;
  if (!apiKey || apiKey.startsWith('your_')) {
    throw new Error(
      'OCR.space API key is not configured. Add EXPO_PUBLIC_OCR_SPACE_API_KEY to your .env file.'
    );
  }

  // Read local image as base64 using Expo SDK 58 File API
  const file = new File(imageUri);
  const base64 = await file.base64();
  const extension = imageUri.toLowerCase().endsWith('.png') ? 'png' : 'jpeg';

  const formData = new FormData();
  formData.append('base64Image', `data:image/${extension};base64,${base64}`);
  formData.append('language', 'tur'); // Supports Turkish + Latin/English characters well with Engine 2
  formData.append('isOverlayRequired', 'false');
  formData.append('OCREngine', '2'); // Engine 2 is significantly better for business cards & badges
  formData.append('scale', 'true');

  const response = await fetch(OCR_SPACE_ENDPOINT, {
    method: 'POST',
    headers: {
      apikey: apiKey,
    },
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`OCR request failed with status ${response.status}.`);
  }

  const json = (await response.json()) as {
    IsErroredOnProcessing?: boolean;
    ErrorMessage?: string[] | string;
    ParsedResults?: Array<{ ParsedText?: string }>;
  };

  if (json.IsErroredOnProcessing) {
    const errMsg = Array.isArray(json.ErrorMessage)
      ? json.ErrorMessage.join(' ')
      : json.ErrorMessage || 'OCR processing failed.';
    throw new Error(errMsg);
  }

  const rawText = (json.ParsedResults ?? [])
    .map((r) => r.ParsedText ?? '')
    .join('\n')
    .trim();

  return parseBusinessCardText(rawText);
}

/**
 * Heuristic parser for extracting structured contact information from raw OCR text.
 * Handles both English and Turkish job titles, phone formats, emails, and LinkedIn handles.
 */
export function parseBusinessCardText(rawText: string): OCRBusinessCardResult {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 1);

  const emailMatch = rawText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  const email = emailMatch?.[0];

  const phoneMatch = rawText.match(
    /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)?\d{3}[\s.-]?\d{2}[\s.-]?\d{2}|\+?\d[\d\s().-]{8,16}\d/
  );
  const phone = phoneMatch?.[0]?.trim();

  const linkedinMatch = rawText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  const linkedinUrl = linkedinMatch
    ? linkedinMatch[0].startsWith('http')
      ? linkedinMatch[0]
      : `https://${linkedinMatch[0]}`
    : undefined;

  const websiteMatch = rawText.match(
    /(?:https?:\/\/)?(?:www\.)?(?!linkedin\.com)[a-zA-Z0-9-]+\.(?:com|io|org|net|co|dev|edu|tr|com\.tr)(?:\/[^\s]*)?/i
  );
  const website =
    websiteMatch && (!email || !email.includes(websiteMatch[0]))
      ? websiteMatch[0]
      : undefined;

  const titleKeywords =
    /\b(ceo|cto|cfo|coo|founder|co-founder|engineer|developer|designer|manager|director|lead|architect|professor|prof\.|dr\.|student|öğrenci|mühendis|yönetici|kurucu|tasarımcı|uzman|danışman|analyst|consultant|intern|stajyer)\b/i;

  const companyKeywords =
    /\b(inc\.?|ltd\.?|llc|a\.ş\.?|corp\.?|labs?|tech|technologies|studio|university|üniversitesi|solutions|group|holding|bank|yazılım|bilişim)\b/i;

  let fullName: string | undefined;
  let title: string | undefined;
  let company: string | undefined;

  const remainingLines = lines.filter((line) => {
    if (email && line.includes(email)) return false;
    if (phone && line.includes(phone)) return false;
    if (linkedinMatch && line.toLowerCase().includes('linkedin.com')) return false;
    if (website && line.includes(website)) return false;
    return true;
  });

  for (const line of remainingLines) {
    if (!title && titleKeywords.test(line)) {
      title = line;
    } else if (!company && companyKeywords.test(line)) {
      company = line;
    } else if (
      !fullName &&
      /^[A-Za-zÇĞİÖŞÜçğıöşü.\s-]{3,40}$/.test(line) &&
      line.split(/\s+/).length >= 2 &&
      line.split(/\s+/).length <= 4
    ) {
      fullName = line;
    }
  }

  // Fallbacks for name / company from remaining lines
  if (!fullName && remainingLines.length > 0) {
    fullName = remainingLines[0];
  }
  if (!company && email) {
    const domain = email.split('@')[1]?.split('.')[0];
    if (domain && !['gmail', 'hotmail', 'outlook', 'yahoo', 'icloud'].includes(domain.toLowerCase())) {
      company = domain.charAt(0).toUpperCase() + domain.slice(1);
    }
  }

  const foundCount = [fullName, title, company, email, phone].filter(Boolean).length;
  const confidence: OCRBusinessCardResult['confidence'] =
    foundCount >= 4 ? 'high' : foundCount >= 2 ? 'medium' : 'low';

  return {
    rawText,
    fullName,
    title,
    company,
    email,
    phone,
    linkedinUrl,
    website,
    confidence,
  };
}
