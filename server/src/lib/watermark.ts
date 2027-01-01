import sharp from "sharp";

const BRAND = "DE SENSATIONAL MEDIA";
const DOMAIN = "sensationalmedia.com.ng";

function escapeXml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function watermarkImage(input: Buffer, contentType: string): Promise<{ buffer: Buffer; contentType: string; ext: string }> {
  const image = sharp(input, { failOn: "none", animated: false }).rotate();
  const meta = await image.metadata();
  const width = meta.width ?? 1200;
  const height = meta.height ?? 800;

  // Resize very large images down for web (keep aspect), max width 1600.
  const targetWidth = width > 1600 ? 1600 : width;
  const resized = image.resize({ width: targetWidth, withoutEnlargement: true });
  const resizedMeta = await sharp(await resized.toBuffer()).metadata();
  const w = resizedMeta.width ?? targetWidth;
  const h = resizedMeta.height ?? Math.round((height * targetWidth) / width);

  // Watermark sizing scales with image width.
  const pad = Math.max(16, Math.round(w * 0.025));
  const font = Math.max(16, Math.round(w * 0.022));
  const smallFont = Math.max(12, Math.round(w * 0.016));
  const boxW = Math.max(260, Math.round(w * 0.46));
  const boxH = Math.round(font + smallFont + pad * 1.6);
  const x = w - boxW - pad;
  const y = h - boxH - pad;

  const safeBrand = escapeXml(BRAND);
  const safeDomain = escapeXml(DOMAIN);
  const svg = Buffer.from(
    `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <filter id="s" x="-5%" y="-10%" width="110%" height="130%">
          <feDropShadow dx="0" dy="1" stdDeviation="2" flood-color="#000" flood-opacity="0.55"/>
        </filter>
      </defs>
      <g filter="url(#s)">
        <rect x="${x}" y="${y}" rx="${Math.round(boxH * 0.28)}" ry="${Math.round(boxH * 0.28)}" width="${boxW}" height="${boxH}" fill="rgba(0,0,0,0.38)" stroke="rgba(201,151,0,0.75)" stroke-width="1"/>
        <rect x="${x + 10}" y="${y + Math.round(boxH * 0.22)}" width="${Math.max(6, Math.round(w * 0.004))}" height="${Math.round(boxH * 0.56)}" rx="3" fill="#C99700"/>
        <text x="${x + 26}" y="${y + pad + font - 2}" font-family="Arial, Helvetica, sans-serif" font-size="${font}" font-weight="700" fill="#FFFFFF">${safeBrand}</text>
        <text x="${x + 26}" y="${y + pad + font + smallFont + 2}" font-family="Arial, Helvetica, sans-serif" font-size="${smallFont}" font-weight="600" fill="#F3D58A">${safeDomain}</text>
      </g>
    </svg>`
  );

  // Also add a faint centered diagonal watermark for anti-repost protection.
  const diagFont = Math.max(20, Math.round(w * 0.03));
  const diagonal = Buffer.from(
    `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
      <g transform="rotate(-28 ${Math.round(w / 2)} ${Math.round(h / 2)})" opacity="0.13">
        <text x="${Math.round(w / 2)}" y="${Math.round(h / 2)}" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="${diagFont}" font-weight="700" fill="#FFFFFF">${safeDomain}</text>
      </g>
    </svg>`
  );

  const pipeline = sharp(await resized.toBuffer(), { failOn: "none" }).composite([
    { input: diagonal, top: 0, left: 0 },
    { input: svg, top: 0, left: 0 },
  ]);

  // Output webp for size/quality unless original was gif (keep gif static as png/webp not ideal) - but we disabled animated.
  const format = contentType === "image/png" ? "png" : "webp";
  const out =
    format === "png"
      ? await pipeline.png({ quality: 90, compressionLevel: 9 }).toBuffer()
      : await pipeline.webp({ quality: 82, effort: 4 }).toBuffer();

  return {
    buffer: out,
    contentType: format === "png" ? "image/png" : "image/webp",
    ext: format === "png" ? "png" : "webp",
  };
}
