#!/usr/bin/env node
/**
 * Upload tous les visuels WebP du dossier public/images/blog/ vers Vercel Blob
 * et met à jour src/lib/blog-blob-manifest.json avec les URLs publiques retournées.
 *
 * Prérequis :
 *   export BLOB_READ_WRITE_TOKEN="vercel_blob_rw_..."
 *   node scripts/upload-blog-images-to-blob.mjs
 */

import fs from "node:fs";
import path from "node:path";
import { put } from "@vercel/blob";

const ROOT = path.resolve(import.meta.dirname, "..");
const IMAGES_DIR = path.join(ROOT, "public", "images", "blog");
const MANIFEST_PATH = path.join(ROOT, "src", "lib", "blog-blob-manifest.json");

async function main() {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  if (!token) {
    console.error(
      "Erreur : variable BLOB_READ_WRITE_TOKEN manquante. Définissez-la depuis Vercel Dashboard > Storage > Blob."
    );
    process.exit(1);
  }

  if (!fs.existsSync(IMAGES_DIR)) {
    console.error(`Dossier introuvable : ${IMAGES_DIR}`);
    process.exit(1);
  }

  const files = fs
    .readdirSync(IMAGES_DIR)
    .filter((f) => f.endsWith(".webp"))
    .sort();

  if (files.length === 0) {
    console.error("Aucun fichier .webp trouvé dans public/images/blog/.");
    process.exit(1);
  }

  const manifest = fs.existsSync(MANIFEST_PATH)
    ? JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf-8"))
    : {};

  console.log(`Upload de ${files.length} visuels WebP vers Vercel Blob...`);

  for (const file of files) {
    const absPath = path.join(IMAGES_DIR, file);
    const buffer = fs.readFileSync(absPath);
    const blob = await put(`blog/${file}`, buffer, {
      access: "public",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "image/webp",
      token,
    });
    const localKey = `/images/blog/${file}`;
    manifest[localKey] = blob.url;
    console.log(`OK  ${localKey} -> ${blob.url}`);
  }

  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, "utf-8");
  console.log(`Manifeste mis à jour : ${MANIFEST_PATH} (${Object.keys(manifest).length} entrées).`);
}

main().catch((err) => {
  console.error("Échec upload Vercel Blob :", err);
  process.exit(1);
});
