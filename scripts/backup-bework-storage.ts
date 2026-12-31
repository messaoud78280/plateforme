/**
 * Copie les objets des buckets documents et messagerie vers un dossier local.
 * N’affiche aucune clé. Ne supprime aucun objet distant.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const dest = process.argv[2];
if (!dest) {
  console.error("Dossier de destination manquant.");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Variables Storage absentes — copie des fichiers impossible.");
  process.exit(1);
}

const supabase = createClient(url, key);
const buckets = ["documents", "messagerie"] as const;

type ManifestRow = {
  bucket: string;
  path: string;
  bytes: number;
};

async function listAll(bucket: string, prefix = ""): Promise<string[]> {
  const paths: string[] = [];
  let offset = 0;
  for (;;) {
    const { data, error } = await supabase.storage.from(bucket).list(prefix, {
      limit: 100,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
    if (error) throw new Error(`Liste Storage impossible (${bucket}).`);
    if (!data?.length) break;
    for (const item of data) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id == null) {
        paths.push(...(await listAll(bucket, path)));
      } else {
        paths.push(path);
      }
    }
    if (data.length < 100) break;
    offset += data.length;
  }
  return paths;
}

async function main() {
  const manifest: ManifestRow[] = [];
  for (const bucket of buckets) {
    const paths = await listAll(bucket);
    for (const path of paths) {
      const { data, error } = await supabase.storage.from(bucket).download(path);
      if (error || !data) throw new Error(`Téléchargement impossible (${bucket}).`);
      const bytes = Buffer.from(await data.arrayBuffer());
      const target = join(dest, bucket, path);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, bytes);
      manifest.push({ bucket, path, bytes: bytes.length });
    }
  }
  writeFileSync(join(dest, "manifest.json"), JSON.stringify({ objects: manifest }, null, 2));
  console.log(`Storage copié : ${manifest.length} objet(s).`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Échec copie Storage");
  process.exit(1);
});
