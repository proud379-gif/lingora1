import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const LANG_MAP: Record<string, string> = {
  th: "th",
  "th-th": "th",
  ko: "ko",
  "ko-kr": "ko",
  ja: "ja",
  "ja-jp": "ja",
  zh: "zh-CN",
  "zh-cn": "zh-CN",
  "zh-hans": "zh-CN",
  "zh-tw": "zh-TW",
  "zh-hant": "zh-TW",
  en: "en",
  "en-us": "en",
  "en-gb": "en-GB",
  fr: "fr",
  "fr-fr": "fr",
  es: "es",
  "es-es": "es",
  de: "de",
  "de-de": "de",
};

const MAX_CACHE_ENTRIES = 160;
const audioCache = new Map<string, Buffer>();

function resolveTtsLang(raw: string): string {
  const cleaned = raw.trim().replace(/_/g, "-").toLowerCase();
  if (LANG_MAP[cleaned]) return LANG_MAP[cleaned];
  const base = cleaned.split("-")[0];
  return LANG_MAP[base] || "en";
}

function splitIntoChunks(text: string, maxLen = 180): string[] {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLen) return normalized ? [normalized] : [];

  const parts = normalized.split(/(?<=[.!?。！？；;,\n])\s*/);
  const chunks: string[] = [];
  let current = "";

  for (const part of parts) {
    if (!part) continue;
    if ((current + " " + part).trim().length <= maxLen) {
      current = (current ? `${current} ` : "") + part;
    } else {
      if (current) chunks.push(current.trim());
      if (part.length <= maxLen) {
        current = part;
      } else {
        for (let i = 0; i < part.length; i += maxLen) {
          chunks.push(part.slice(i, i + maxLen));
        }
        current = "";
      }
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

function cacheSet(key: string, buf: Buffer) {
  if (audioCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = audioCache.keys().next().value;
    if (oldestKey) audioCache.delete(oldestKey);
  }
  audioCache.set(key, buf);
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const rawLang = searchParams.get("lang") || "en-US";
    const rawText = (searchParams.get("text") || "").trim();

    if (!rawText) {
      return NextResponse.json({ error: "Missing text parameter." }, { status: 400 });
    }

    const text = rawText.slice(0, 600);
    const tl = resolveTtsLang(rawLang);
    const cacheKey = `${tl}:${text}`;

    const cached = audioCache.get(cacheKey);
    if (cached) {
      return new NextResponse(new Uint8Array(cached), {
        status: 200,
        headers: {
          "Content-Type": "audio/mpeg",
          "Content-Length": String(cached.byteLength),
          "Cache-Control": "public, max-age=86400, immutable",
          "X-Lingora-TTS-Cache": "HIT",
          "X-Lingora-TTS-Lang": tl,
        },
      });
    }

    const chunks = splitIntoChunks(text, 180);
    const buffers: Buffer[] = [];

    for (const chunk of chunks) {
      const upstreamUrl = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${encodeURIComponent(
        tl
      )}&q=${encodeURIComponent(chunk)}`;

      const upstreamRes = await fetch(upstreamUrl, {
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
          Accept: "audio/mpeg,*/*",
        },
        signal: AbortSignal.timeout(8000),
      });

      if (!upstreamRes.ok) {
        return NextResponse.json(
          { error: `Upstream TTS returned ${upstreamRes.status}` },
          { status: 502 }
        );
      }

      const arr = await upstreamRes.arrayBuffer();
      if (arr.byteLength === 0) {
        return NextResponse.json({ error: "Upstream TTS returned empty audio." }, { status: 502 });
      }
      buffers.push(Buffer.from(arr));
    }

    const merged = Buffer.concat(buffers);
    cacheSet(cacheKey, merged);

    return new NextResponse(new Uint8Array(merged), {
      status: 200,
      headers: {
        "Content-Type": "audio/mpeg",
        "Content-Length": String(merged.byteLength),
        "Cache-Control": "public, max-age=86400, immutable",
        "X-Lingora-TTS-Cache": "MISS",
        "X-Lingora-TTS-Lang": tl,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "TTS proxy failure";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
