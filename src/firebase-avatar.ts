import { check } from "./event.ts";

const maxBytes = 4 * 1024 * 1024;
const warning = "No se pudo copiar el avatar. Se conserva la foto anterior.";

function firebaseURL(value: string) {
  if (value.length > 4096) return;
  const url = URL.parse(value);
  if (
    !url ||
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.port
  )
    return;
  const host = url.hostname;
  if (
    host === "firebasestorage.googleapis.com" ||
    host === "storage.googleapis.com" ||
    /^[a-z0-9][a-z0-9.-]*\.storage\.googleapis\.com$/.test(host) ||
    /^[a-z0-9][a-z0-9-]*\.(web\.app|firebaseapp\.com)$/.test(host)
  )
    return url;
}

async function readImage(response: Response) {
  const body = response.body;
  if (
    !body ||
    response.status !== 200 ||
    Number(response.headers.get("content-length")) > maxBytes
  ) {
    await body?.cancel();
    throw Error("Imagen no disponible");
  }
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const part of body) {
    size += part.byteLength;
    if (size > maxBytes) throw Error("Imagen demasiado grande");
    chunks.push(part);
  }
  const bytes = Buffer.concat(chunks);
  // Restrict input to raster formats before invoking the image decoder.
  if (!(
    bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" ||
    bytes.subarray(0, 3).toString("hex") === "ffd8ff" ||
    ["GIF87a", "GIF89a"].includes(bytes.toString("ascii", 0, 6)) ||
    (bytes.toString("ascii", 0, 4) === "RIFF" &&
      bytes.toString("ascii", 8, 12) === "WEBP")
  ))
    throw Error("Formato no admitido");
  return bytes;
}

// Called only for authenticated bot requests. Do not save or log signed download URLs.
export async function prepareBotAvatar(
  input: Record<string, unknown>,
  guild: string,
  download: typeof fetch = fetch,
) {
  if (!["link", "member_update", "member_join"].includes(String(input.op)))
    return;
  const source = input.avatarUrl !== undefined ? input.avatarUrl : input.avatar;
  delete input.avatarUrl;
  if (source === undefined || source === null) {
    input.avatar = source;
    return;
  }
  if (
    typeof source === "string" &&
    source.startsWith("data:image/png;base64,")
  ) {
    input.avatar = source;
    return;
  }
  check(
    guild &&
      input.guild === guild &&
      typeof input.uid === "string" &&
      /^\d{16,21}$/.test(input.uid) &&
      Array.isArray(input.roles),
  );
  delete input.avatar;
  const url = typeof source === "string" ? firebaseURL(source) : undefined;
  if (!url) return warning;
  try {
    const response = await download(url, {
      redirect: "error",
      credentials: "omit",
      signal: AbortSignal.timeout(3500),
    });
    const bytes = await readImage(response);
    const { default: sharp } = await import("sharp");
    const png = await sharp(bytes, { limitInputPixels: 4096 * 4096, pages: 1 })
      .autoOrient()
      .resize(96, 96, { fit: "cover" })
      .png({ palette: true, colours: 256 })
      .toBuffer();
    if (png.length > 16384) return warning;
    input.avatar = "data:image/png;base64," + png.toString("base64");
  } catch {
    return warning;
  }
}
