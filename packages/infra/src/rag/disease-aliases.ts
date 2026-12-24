import type { VectorFilter } from "@anvia/core/vector-store";
import type { Disease } from "./disease.schema";

const aliasKeys = Array.from({ length: 8 }, (_, index) => `alias${index + 1}`);

function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

// Keep the metadata keys and normalized values compatible with existing Qdrant points.
export function aliasMetadata(disease: Disease) {
  const aliases = new Set<string>();
  for (const name of [disease.name, disease.alternateName]) {
    for (const part of [name, ...name.split(/[,/]/)]) {
      const alias = normalize(part);
      aliases.add(alias);
      aliases.add(alias.replace(/^infeksi-/, "").replace(/-(pada-)?kucing$/, ""));
    }
  }
  aliases.delete(disease.slug);
  aliases.delete("");
  if (aliases.size > aliasKeys.length) {
    throw new Error(`Too many aliases for ${disease.slug}`);
  }
  return Object.fromEntries([...aliases].map((alias, index) => [aliasKeys[index], alias]));
}

export function diseaseFilter(query: string): VectorFilter | undefined {
  const value = normalize(query);
  if (!value) return;
  const match = (key: string): VectorFilter => ({ type: "eq", key, value });
  return { type: "or", filters: [match("slug"), ...aliasKeys.map(match)] };
}
