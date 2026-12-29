import crypto from "node:crypto";
import zlib from "node:zlib";

export const AI_FRAME_STYLES = [
  "Futuristic",
  "Cyberpunk",
  "Neon",
  "Galaxy",
  "Luxury",
  "Crystal",
  "Fantasy",
  "Minimal",
  "Gaming",
] as const;

export type AiFrameStyle = (typeof AI_FRAME_STYLES)[number];

export interface AiFrameStyleMeta {
  id: AiFrameStyle;
  label: string;
  labelTh: string;
  badge: string;
  swatchGradient: string;
  colors: [[number, number, number], [number, number, number], [number, number, number]];
  descriptionTh: string;
}

export const AI_FRAME_STYLE_CATALOG: AiFrameStyleMeta[] = [
  {
    id: "Futuristic",
    label: "Futuristic",
    labelTh: "ล้ำยุค HUD",
    badge: "🛸",
    swatchGradient: "from-cyan-400 via-blue-500 to-indigo-600",
    colors: [[34, 211, 238], [59, 130, 246], [99, 102, 241]],
    descriptionTh: "วงแหวนโฮโลแกรม เส้นสแกนและเรืองแสงฟ้า-ครามแบบไซไฟ",
  },
  {
    id: "Cyberpunk",
    label: "Cyberpunk",
    labelTh: "ไซเบอร์พังก์",
    badge: "⚡",
    swatchGradient: "from-fuchsia-500 via-pink-500 to-cyan-400",
    colors: [[236, 72, 153], [168, 85, 247], [34, 211, 238]],
    descriptionTh: "สีชมพูบานเย็นตัดฟ้านีออน พร้อมแถบไซเบอร์คมชัด",
  },
  {
    id: "Neon",
    label: "Neon",
    labelTh: "นีออนเรืองแสง",
    badge: "✨",
    swatchGradient: "from-emerald-400 via-teal-400 to-sky-500",
    colors: [[52, 211, 153], [20, 184, 166], [56, 189, 248]],
    descriptionTh: "ขอบไฟเลเซอร์เรืองแสงสว่างโดดเด่นสะดุดตา",
  },
  {
    id: "Galaxy",
    label: "Galaxy",
    labelTh: "กาแล็กซีดวงดาว",
    badge: "🌌",
    swatchGradient: "from-indigo-600 via-violet-500 to-pink-400",
    colors: [[99, 102, 241], [168, 85, 247], [244, 114, 182]],
    descriptionTh: "เนบิวลาจักรวาลสีม่วงคราม พร้อมละอองดาวระยิบระยับ",
  },
  {
    id: "Luxury",
    label: "Luxury",
    labelTh: "ทองคำหรูหรา",
    badge: "👑",
    swatchGradient: "from-amber-300 via-yellow-500 to-orange-500",
    colors: [[253, 224, 71], [245, 158, 11], [217, 119, 6]],
    descriptionTh: "โลหะทองคำ 24K เงางาม พร้อมอัญมณีประดับขอบ",
  },
  {
    id: "Crystal",
    label: "Crystal",
    labelTh: "คริสตัลผลึกแก้ว",
    badge: "💎",
    swatchGradient: "from-sky-300 via-cyan-200 to-violet-400",
    colors: [[125, 211, 252], [165, 243, 252], [192, 132, 252]],
    descriptionTh: "เหลี่ยมผลึกคริสตัลใสสะท้อนแสงรุ้งพรีเมียม",
  },
  {
    id: "Fantasy",
    label: "Fantasy",
    labelTh: "แฟนตาซีเวทมนตร์",
    badge: "🪄",
    swatchGradient: "from-emerald-400 via-lime-400 to-amber-300",
    colors: [[52, 211, 153], [163, 230, 53], [251, 191, 36]],
    descriptionTh: "อักขระเวทมนตร์สีเขียวมรกต-ทอง พร้อมละอองแสง",
  },
  {
    id: "Minimal",
    label: "Minimal",
    labelTh: "มินิมอลเรียบหรู",
    badge: "🤍",
    swatchGradient: "from-slate-300 via-indigo-200 to-sky-300",
    colors: [[148, 163, 184], [129, 140, 248], [125, 211, 252]],
    descriptionTh: "กรอบมุกไล่เฉดนุ่มนวลสะอาดตา สไตล์สตูดิโอ",
  },
  {
    id: "Gaming",
    label: "Gaming",
    labelTh: "เกมมิ่งอีสปอร์ต",
    badge: "🎮",
    swatchGradient: "from-rose-500 via-purple-600 to-amber-400",
    colors: [[244, 63, 94], [147, 51, 234], [250, 204, 21]],
    descriptionTh: "เกราะอีสปอร์ตทรงพลัง พร้อมลูกศรระดับแชมป์",
  },
];

// Validate real PNG data URL including header magic bytes (89 50 4E 47 0D 0A 1A 0A)
export function isValidPngDataUrl(val: string): boolean {
  if (!val || typeof val !== "string") return false;
  const trimmed = val.trim();
  const prefix = "data:image/png;base64,";
  if (!trimmed.startsWith(prefix) || trimmed.length > 1_500_000) return false;
  try {
    const b64 = trimmed.slice(prefix.length);
    const buf = Buffer.from(b64, "base64");
    if (buf.length < 32) return false;
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  } catch {
    return false;
  }
}

// CRC32 table for pure Node RGBA PNG encoding
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodeRgbaPng(width: number, height: number, rgba: Uint8Array): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter None
    raw.set(rgba.subarray(y * stride, (y + 1) * stride), rowStart + 1);
  }

  const compressed = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : Math.round(n);
}

function lerpColor(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const k = Math.max(0, Math.min(1, t));
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

function resolvePromptPalette(
  prompt: string,
  styleMeta: AiFrameStyleMeta,
  seedHash: number
): [[number, number, number], [number, number, number], [number, number, number]] {
  const lower = prompt.toLowerCase();
  let [c1, c2, c3] = styleMeta.colors;

  if (/แดง|fire|crimson|ruby|red|มังกร|dragon|lava/.test(lower)) {
    c1 = [244, 63, 94];
    c2 = [251, 146, 60];
    c3 = [250, 204, 21];
  } else if (/ทอง|gold|royal|crown|มงกุฎ|หรู/.test(lower)) {
    c1 = [253, 224, 71];
    c2 = [245, 158, 11];
    c3 = [234, 88, 12];
  } else if (/ชมพู|ซากุระ|pink|sakura|rose|flower/.test(lower)) {
    c1 = [244, 114, 182];
    c2 = [236, 72, 153];
    c3 = [192, 132, 252];
  } else if (/เขียว|มรกต|emerald|mint|forest|green|ธรรมชาติ/.test(lower)) {
    c1 = [52, 211, 153];
    c2 = [16, 185, 129];
    c3 = [56, 189, 248];
  } else if (/ฟ้า|น้ำแข็ง|ice|ocean|blue|cyan|crystal|เพชร/.test(lower)) {
    c1 = [56, 189, 248];
    c2 = [34, 211, 238];
    c3 = [129, 140, 248];
  } else if (/ม่วง|galaxy|violet|purple|อวกาศ|ดาว/.test(lower)) {
    c1 = [139, 92, 246];
    c2 = [192, 132, 252];
    c3 = [244, 114, 182];
  } else if (/รุ้ง|rainbow|aurora|แสงเหนือ/.test(lower)) {
    c1 = [52, 211, 153];
    c2 = [56, 189, 248];
    c3 = [236, 72, 153];
  }

  // Subtle deterministic variation from prompt seed so "Regenerate" produces fresh color balance
  const shift = ((seedHash % 31) - 15) * 1.1;
  const tweak = (c: [number, number, number]): [number, number, number] => [
    clampByte(c[0] + shift),
    clampByte(c[1] - shift * 0.6),
    clampByte(c[2] + shift * 0.8),
  ];
  return [tweak(c1), tweak(c2), tweak(c3)];
}

/**
 * Synthesizes a high-craft 256x256 transparent-center RGBA PNG circular avatar frame.
 * Center (r <= 0.715) is 100% transparent (alpha = 0) so avatars sit crisply inside.
 */
function synthesizeTransparentFramePng(params: {
  prompt: string;
  style: AiFrameStyle;
  seed: string;
}): string {
  const size = 256;
  const rgba = new Uint8Array(size * size * 4);
  const styleMeta =
    AI_FRAME_STYLE_CATALOG.find((s) => s.id === params.style) || AI_FRAME_STYLE_CATALOG[0];

  const hashBytes = crypto
    .createHash("sha256")
    .update(`${params.style}:${params.prompt}:${params.seed}`)
    .digest();
  const seedHash = hashBytes.readUInt32BE(0);
  const phaseOffset = (seedHash % 360) * (Math.PI / 180);
  const [c1, c2, c3] = resolvePromptPalette(params.prompt, styleMeta, seedHash);

  const half = size / 2;
  const innerCut = 0.715;
  const outerRing = 0.885;
  const maxGlow = 0.99;

  // Star/gem sparkles positioned deterministically around ring
  const gemCount =
    params.style === "Galaxy" || params.style === "Fantasy"
      ? 14
      : params.style === "Minimal"
      ? 4
      : 8;
  const gems: Array<{ x: number; y: number; r: number; bright: number }> = [];
  for (let i = 0; i < gemCount; i++) {
    const angle = phaseOffset + (i * Math.PI * 2) / gemCount + ((hashBytes[i % 16] % 12) - 6) * 0.025;
    const rad =
      params.style === "Luxury" || params.style === "Gaming"
        ? i % 2 === 0
          ? 0.815
          : 0.9
        : 0.77 + (hashBytes[(i + 7) % 32] / 255) * 0.16;
    gems.push({
      x: Math.cos(angle) * rad,
      y: Math.sin(angle) * rad,
      r: i % 2 === 0 ? 0.036 : 0.022,
      bright: i % 2 === 0 ? 1 : 0.78,
    });
  }

  for (let py = 0; py < size; py++) {
    const ny = (py + 0.5 - half) / half;
    for (let px = 0; px < size; px++) {
      const nx = (px + 0.5 - half) / half;
      const dist = Math.hypot(nx, ny);
      if (dist <= innerCut - 0.015 || dist >= maxGlow) continue;

      const angle = Math.atan2(ny, nx);
      const normAngle = (angle + Math.PI) / (2 * Math.PI);
      const idx = (py * size + px) * 4;

      // Multi-stop circular gradient
      const waveT = 0.5 + 0.5 * Math.sin(angle * 2 + phaseOffset);
      const secondaryT = 0.5 + 0.5 * Math.cos(angle * 3 - phaseOffset);
      let rgb = lerpColor(c1, c2, waveT);
      rgb = lerpColor(rgb, c3, secondaryT * 0.65);

      let alpha = 0;

      // Anti-aliased inner hole edge + luminous inner rim
      if (dist >= innerCut - 0.015 && dist <= outerRing) {
        const innerFade = Math.min(1, Math.max(0, (dist - (innerCut - 0.012)) / 0.022));
        alpha = innerFade;

        // Crisp inner bevel highlight
        if (dist >= innerCut && dist <= innerCut + 0.032) {
          const rimMix = 1 - Math.abs(dist - (innerCut + 0.014)) / 0.02;
          rgb = lerpColor(rgb, [255, 255, 255], Math.max(0, rimMix) * 0.72);
        }

        // Outer metallic trim
        if (dist >= outerRing - 0.026 && dist <= outerRing) {
          rgb = lerpColor(rgb, [255, 255, 255], 0.45);
        }

        // Style-specific ring patterns
        if (params.style === "Futuristic" || params.style === "Cyberpunk") {
          const ticks = Math.sin(angle * 24 + phaseOffset);
          const slot = dist > 0.775 && dist < 0.835;
          if (slot && ticks > 0.55) {
            alpha *= 0.32;
          } else if (dist > 0.795 && dist < 0.815) {
            rgb = lerpColor(rgb, [255, 255, 255], 0.6);
          }
          if (params.style === "Cyberpunk" && Math.abs(Math.sin(angle * 4)) > 0.92) {
            rgb = lerpColor(rgb, c3, 0.85);
          }
        } else if (params.style === "Crystal") {
          const facet = Math.abs(((normAngle * 16) % 1) - 0.5) * 2;
          rgb = lerpColor(rgb, [255, 255, 255], facet * 0.55);
        } else if (params.style === "Luxury") {
          const spec = Math.pow(0.5 + 0.5 * Math.cos(angle * 4 + phaseOffset), 3);
          rgb = lerpColor(rgb, [255, 252, 230], spec * 0.72);
        } else if (params.style === "Gaming") {
          const chevron = Math.abs(Math.cos(angle * 4));
          if (chevron > 0.86 && dist > 0.75) {
            rgb = lerpColor(rgb, [255, 255, 255], 0.55);
          }
        } else if (params.style === "Galaxy" || params.style === "Fantasy") {
          const swirl = 0.5 + 0.5 * Math.sin(angle * 5 + dist * 22 + phaseOffset);
          rgb = lerpColor(rgb, [255, 255, 255], swirl * 0.34);
        } else if (params.style === "Minimal") {
          const sheen = 0.5 + 0.5 * Math.cos(angle * 2 + phaseOffset);
          rgb = lerpColor(rgb, [255, 255, 255], 0.28 + sheen * 0.25);
        }
      } else if (dist > outerRing && dist < maxGlow) {
        // Feathered outer glow halo
        const glowT = 1 - (dist - outerRing) / (maxGlow - outerRing);
        alpha = Math.pow(Math.max(0, glowT), 1.85) * 0.68;
      }

      // Overlay sparkle / gem ornaments
      for (const g of gems) {
        const gd = Math.hypot(nx - g.x, ny - g.y);
        if (gd < g.r) {
          const core = 1 - gd / g.r;
          rgb = lerpColor(rgb, [255, 255, 255], core * g.bright);
          alpha = Math.max(alpha, Math.min(1, core * 1.15));
        }
      }

      if (alpha > 0.005) {
        rgba[idx] = clampByte(rgb[0]);
        rgba[idx + 1] = clampByte(rgb[1]);
        rgba[idx + 2] = clampByte(rgb[2]);
        rgba[idx + 3] = clampByte(Math.min(1, alpha) * 255);
      }
    }
  }

  const pngBuffer = encodeRgbaPng(size, size, rgba);
  return `data:image/png;base64,${pngBuffer.toString("base64")}`;
}

export async function generateAiFrameImage(params: {
  prompt: string;
  style: AiFrameStyle;
  seed?: string;
}): Promise<{
  imageDataUrl: string;
  title: string;
  provider: "openai" | "lingora-studio-png";
}> {
  const cleanPrompt = params.prompt.trim().slice(0, 260);
  const styleMeta =
    AI_FRAME_STYLE_CATALOG.find((s) => s.id === params.style) || AI_FRAME_STYLE_CATALOG[0];
  const shortTitle = `${styleMeta.label} · ${cleanPrompt.slice(0, 32)}${
    cleanPrompt.length > 32 ? "…" : ""
  }`;

  // Optional external OpenAI transparent PNG generation when server-only OPENAI_API_KEY is configured
  const openAiKey = process.env.OPENAI_API_KEY?.trim();
  if (openAiKey) {
    try {
      const engineeredPrompt = [
        `Circular profile avatar border frame in ${styleMeta.label} style.`,
        `Design theme: ${cleanPrompt}.`,
        "Strictly circular outer decorative ring/halo frame centered on the canvas.",
        "The center inside the circle MUST be 100% completely transparent alpha=0 so a user avatar fits cleanly inside.",
        "No faces, no text, no watermark, crisp glowing PNG with transparent background.",
      ].join(" ");

      const res = await fetch("https://api.openai.com/v1/images/generations", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${openAiKey}`,
          "Content-Type": "application/json",
        },
        signal: AbortSignal.timeout(25000),
        body: JSON.stringify({
          model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-1",
          prompt: engineeredPrompt,
          size: "1024x1024",
          background: "transparent",
          output_format: "png",
          quality: "medium",
        }),
      });

      if (res.ok) {
        const json = (await res.json()) as {
          data?: Array<{ b64_json?: string }>;
        };
        const b64 = json.data?.[0]?.b64_json;
        if (b64) {
          const dataUrl = `data:image/png;base64,${b64}`;
          if (isValidPngDataUrl(dataUrl)) {
            return {
              imageDataUrl: dataUrl,
              title: shortTitle,
              provider: "openai",
            };
          }
        }
      }
    } catch {
      // Fall back gracefully to Lingora built-in transparent PNG synthesizer if external provider times out
    }
  }

  const seed = params.seed || crypto.randomUUID();
  const synthesized = synthesizeTransparentFramePng({
    prompt: cleanPrompt,
    style: params.style,
    seed,
  });
  return {
    imageDataUrl: synthesized,
    title: shortTitle,
    provider: "lingora-studio-png",
  };
}
