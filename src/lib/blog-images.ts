import blobManifest from "./blog-blob-manifest.json";

const MANIFEST_MAP: Record<string, string> = blobManifest as Record<string, string>;

/**
 * Résout l'URL publique d'un visuel de blog WebP :
 * 1. Si le manifeste Vercel Blob contient déjà l'URL uploadée pour le chemin local, la retourne.
 * 2. Si NEXT_PUBLIC_BLOG_BLOB_BASE_URL est défini, réécrit `/images/blog/<fichier>.webp` vers Vercel Blob.
 * 3. Sinon, retourne le chemin local `/images/blog/<fichier>.webp` (ou l'URL absolue déjà fournie).
 */
export function resolveBlogImageUrl(
  imagePathOrUrl: string | null | undefined,
  siteUrl?: string
): string | null {
  if (!imagePathOrUrl) return null;
  const trimmed = imagePathOrUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith("https://") || trimmed.startsWith("http://")) {
    return trimmed;
  }

  if (MANIFEST_MAP[trimmed]) {
    return MANIFEST_MAP[trimmed];
  }

  const blobBase = process.env.NEXT_PUBLIC_BLOG_BLOB_BASE_URL?.trim().replace(/\/+$/, "");
  if (blobBase && trimmed.startsWith("/images/blog/")) {
    const filename = trimmed.slice("/images/blog/".length);
    return `${blobBase}/blog/${filename}`;
  }

  if (siteUrl && trimmed.startsWith("/")) {
    return `${siteUrl.replace(/\/+$/, "")}${trimmed}`;
  }

  return trimmed;
}
