export function extractGoogleDriveFileId(url: string): string | null {
  const fileMatch = url.match(/drive\.google\.com\/file\/d\/([^/?#]+)/i);
  if (fileMatch?.[1]) return fileMatch[1];

  const openMatch = url.match(/drive\.google\.com\/open\?id=([^&#]+)/i);
  if (openMatch?.[1]) return openMatch[1];

  const ucMatch = url.match(/drive\.google\.com\/uc\?(?:.*&)?id=([^&#]+)/i);
  if (ucMatch?.[1]) return ucMatch[1];

  return null;
}
