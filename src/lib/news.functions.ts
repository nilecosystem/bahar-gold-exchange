import { createServerFn } from "@tanstack/react-start";

export type NewsItem = { title: string; link: string; source: string; date: string; topic: "crypto" | "gold" | "fx" };

const FEEDS: Record<NewsItem["topic"], { fa: string; en: string }> = {
  crypto: { fa: "بیت کوین", en: "crypto bitcoin market" },
  gold: { fa: "قیمت طلا", en: "gold price market" },
  fx: { fa: "قیمت دلار", en: "forex dollar euro market" },
};

let cache: { at: number; key: string; items: NewsItem[] } | null = null;

const decode = (s: string) =>
  s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();

async function fetchTopic(topic: NewsItem["topic"], lang: "fa" | "en"): Promise<NewsItem[]> {
  const q = encodeURIComponent(FEEDS[topic][lang] + (lang === "en" ? " when:1d" : ""));
  const url = lang === "fa"
    ? `https://news.google.com/rss/search?q=${q}&hl=fa&gl=IR&ceid=IR:fa`
    : `https://news.google.com/rss/search?q=${q}&hl=en-US&gl=US&ceid=US:en`;
  const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" } });
  if (!res.ok) return [];
  const xml = await res.text();
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].slice(0, 6).map((m) => {
    const b = m[1] ?? "";
    const get = (tag: string) => decode(b.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] ?? "");
    return { title: get("title"), link: get("link"), source: get("source"), date: get("pubDate"), topic };
  }).filter((i) => i.title && i.link.startsWith("http"));
}

export const getMarketNews = createServerFn({ method: "GET" })
  .inputValidator((d: { lang: "fa" | "en" }) => ({ lang: (d?.lang === "en" ? "en" : "fa") as "fa" | "en" }))
  .handler(async ({ data }) => {
    if (cache && cache.key === data.lang && Date.now() - cache.at < 30 * 60_000) return cache.items;
    try {
      const all = await Promise.all((["crypto", "gold", "fx"] as const).map((t) => fetchTopic(t, data.lang).catch(() => [])));
      const items = all.flat();
      if (items.length) cache = { at: Date.now(), key: data.lang, items };
      return items;
    } catch {
      return cache?.items ?? [];
    }
  });
