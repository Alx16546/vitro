export interface FeedArticle {
  id: string;
  feedId: string;
  feedName: string;
  title: string;
  link: string;
  pubDateMs: number;
  pubDateLabel: string;
  summary: string;
  thumbnail?: string;
}

function isHttpUrl(url?: string | null): url is string {
  if (!url) return false;
  const trimmed = url.trim();
  return trimmed.startsWith("http://") || trimmed.startsWith("https://");
}

function stripHtml(raw: string): string {
  const doc = new DOMParser().parseFromString(raw, "text/html");
  return doc.body.textContent?.trim() ?? "";
}

function getByTagText(parent: Element, tagName: string): string {
  const el = parent.getElementsByTagName(tagName)[0];
  return el?.textContent?.trim() ?? "";
}

function extractMediaThumb(item: Element): string | undefined {
  const mediaThumb =
    item.getElementsByTagName("media:thumbnail")[0]?.getAttribute("url") ??
    item.getElementsByTagName("thumbnail")[0]?.getAttribute("url");
  if (isHttpUrl(mediaThumb)) return mediaThumb.trim();

  const mediaContents = Array.from(item.getElementsByTagName("media:content"));
  for (const el of mediaContents) {
    const url = el.getAttribute("url");
    if (!isHttpUrl(url)) continue;
    const type = (el.getAttribute("type") ?? "").toLowerCase();
    const medium = (el.getAttribute("medium") ?? "").toLowerCase();
    const clean = url.split("?")[0].toLowerCase();
    if (
      medium === "image" ||
      type.startsWith("image/") ||
      /\.(png|jpe?g|webp|gif)$/.test(clean)
    ) {
      return url.trim();
    }
  }

  const enclosure = item.querySelector("enclosure[type^='image']")?.getAttribute("url");
  if (isHttpUrl(enclosure)) return enclosure.trim();

  return undefined;
}

export function parseRssOrAtom(
  xmlText: string,
  feedId: string,
  feedName: string,
): FeedArticle[] {
  const doc = new DOMParser().parseFromString(xmlText, "text/xml");
  if (doc.getElementsByTagName("parsererror").length > 0) {
    throw new Error("Invalid XML feed");
  }

  const items = Array.from(doc.getElementsByTagName("item"));

  if (items.length > 0) {
    return items.slice(0, 20).map((item, idx) => {
      const title = getByTagText(item, "title") || "Untitled";
      const rawLink = getByTagText(item, "link");
      const link = isHttpUrl(rawLink) ? rawLink : "";
      const dateStr =
        getByTagText(item, "pubDate") || getByTagText(item, "dc:date");
      const descRaw = getByTagText(item, "description");
      const thumbnail = extractMediaThumb(item);

      const parsedMs = dateStr ? Date.parse(dateStr) : 0;
      const safeMs = Number.isNaN(parsedMs) ? 0 : parsedMs;
      return {
        id: `${feedId}-${idx}-${link || title}`,
        feedId,
        feedName,
        title,
        link,
        pubDateMs: safeMs,
        pubDateLabel: safeMs ? new Date(safeMs).toLocaleDateString() : "",
        summary: stripHtml(descRaw).slice(0, 180),
        thumbnail,
      };
    });
  }

  // Atom <entry>
  const entries = Array.from(doc.getElementsByTagName("entry"));
  return entries.slice(0, 20).map((entry, idx) => {
    const title = getByTagText(entry, "title") || "Untitled";
    const altLink =
      entry.querySelector("link[rel='alternate']")?.getAttribute("href") ??
      entry.getElementsByTagName("link")[0]?.getAttribute("href") ??
      "";
    const link = isHttpUrl(altLink) ? altLink.trim() : "";
    const dateStr =
      getByTagText(entry, "updated") || getByTagText(entry, "published");
    const summaryRaw =
      getByTagText(entry, "summary") || getByTagText(entry, "content");
    const thumbnail = extractMediaThumb(entry);
    const parsedMs = dateStr ? Date.parse(dateStr) : 0;
    const safeMs = Number.isNaN(parsedMs) ? 0 : parsedMs;

    return {
      id: `${feedId}-${idx}-${link || title}`,
      feedId,
      feedName,
      title,
      link,
      pubDateMs: safeMs,
      pubDateLabel: safeMs ? new Date(safeMs).toLocaleDateString() : "",
      summary: stripHtml(summaryRaw).slice(0, 180),
      thumbnail,
    };
  });
}
