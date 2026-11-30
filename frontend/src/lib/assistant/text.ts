// Turning a typed sentence into pieces the assistant can work with.

/** lower-case, no accents: "Müller" -> "muller" */
export function fold(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ß/g, "ss")
    .toLowerCase();
}

/** crude singular form so "cables" matches "cable" */
export function stem(w: string): string {
  if (w.length > 3) {
    if (w.endsWith("ies")) return w.slice(0, -3) + "y";
    if (/(ches|shes|xes|sses|zes)$/.test(w)) return w.slice(0, -2);
    if (w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us")) return w.slice(0, -1);
  }
  return w;
}

export function tokens(s: string): string[] {
  return fold(s)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map(stem);
}

export type Entities = {
  orderNos: string[]; // SO-00012
  poNos: string[]; // PO-00003
  skus: string[]; // ELC-00001
  topN: number | null; // "top 5"
};

export function extract(q: string): Entities {
  const pad = (d: string) => d.padStart(5, "0");
  const orderNos = [...q.matchAll(/\bso[-\s]?(\d{1,6})\b/gi)].map((m) => `SO-${pad(m[1])}`);
  const poNos = [...q.matchAll(/\bpo[-\s]?(\d{1,6})\b/gi)].map((m) => `PO-${pad(m[1])}`);
  const skus = [...q.matchAll(/\b([a-z]{3})-?(\d{5})\b/gi)].map(
    (m) => `${m[1].toUpperCase()}-${m[2]}`,
  );
  const top = /\btop\s+(\d{1,3})\b/i.exec(q);
  return { orderNos, poNos, skus, topN: top ? Number(top[1]) : null };
}

const NAME_NOISE = new Set([
  "gmbh", "ag", "kg", "co", "e", "k", "ek", "und", "the", "and", "of", "for", "inc", "ltd",
]);

/**
 * Items (suppliers, customers...) whose name shares the most distinctive words with the message.
 * Returns only the best-scoring ones, or [] when nothing matches.
 */
export function bestNameMatches<T>(
  items: T[],
  nameOf: (t: T) => string,
  msgTokens: Set<string>,
): T[] {
  let best = 0;
  let found: T[] = [];
  for (const item of items) {
    const words = tokens(nameOf(item)).filter((w) => w.length >= 3 && !NAME_NOISE.has(w));
    const score = words.filter((w) => msgTokens.has(w)).length;
    if (score === 0) continue;
    if (score > best) {
      best = score;
      found = [item];
    } else if (score === best) {
      found.push(item);
    }
  }
  return found;
}
