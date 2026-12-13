const IMAGE_TYPES: Record<string, { mime: string; ext: string }> = {
  jpg: { mime: "image/jpeg", ext: "jpg" },
  jpeg: { mime: "image/jpeg", ext: "jpg" },
  png: { mime: "image/png", ext: "png" },
  webp: { mime: "image/webp", ext: "webp" },
  gif: { mime: "image/gif", ext: "gif" },
  pdf: { mime: "application/pdf", ext: "pdf" },
};

export const MAX_IMAGE_UPLOAD_BYTES = 5 * 1024 * 1024;
export const MAX_CATALOG_UPLOAD_BYTES = 8 * 1024 * 1024;

function startsWith(buffer: Buffer, bytes: number[]): boolean {
  return bytes.every((value, index) => buffer[index] === value);
}

export function detectUploadKind(buffer: Buffer): keyof typeof IMAGE_TYPES | null {
  if (buffer.length < 12) return null;
  if (startsWith(buffer, [0xff, 0xd8, 0xff])) return "jpg";
  if (startsWith(buffer, [0x89, 0x50, 0x4e, 0x47])) return "png";
  if (startsWith(buffer, [0x47, 0x49, 0x46, 0x38])) return "gif";
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "webp";
  }
  if (buffer.subarray(0, 4).toString("ascii") === "%PDF") return "pdf";
  return null;
}

export function sanitizeExtension(filename: string): string {
  return filename.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") ?? "";
}

export function validateImageUpload(file: File, buffer: Buffer): { ext: string; mime: string } | { error: string } {
  if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
    return { error: "File is too large. Maximum size is 5 MB." };
  }

  const detected = detectUploadKind(buffer);
  if (!detected) {
    return { error: "Only JPG, PNG, WEBP, GIF, or PDF files are allowed." };
  }

  const expected = IMAGE_TYPES[detected];
  const declaredExt = sanitizeExtension(file.name);
  if (declaredExt && !(declaredExt in IMAGE_TYPES) && declaredExt !== "jpeg") {
    return { error: "File extension does not match an allowed type." };
  }

  return expected;
}

const CATALOG_EXTENSIONS = new Set(["xlsx", "xls", "csv", "pdf", "docx"]);

export function validateCatalogUpload(file: File, buffer: Buffer): string | null {
  if (file.size > MAX_CATALOG_UPLOAD_BYTES) {
    return "File is too large. Maximum size is 8 MB.";
  }
  const ext = sanitizeExtension(file.name);
  if (!CATALOG_EXTENSIONS.has(ext)) {
    return "Only XLSX, XLS, CSV, PDF, or DOCX files can be imported.";
  }
  if (ext === "pdf" && buffer.subarray(0, 4).toString("ascii") !== "%PDF") {
    return "The uploaded PDF file is invalid.";
  }
  if ((ext === "xlsx" || ext === "docx") && !(buffer[0] === 0x50 && buffer[1] === 0x4b)) {
    return "The uploaded Office file is invalid.";
  }
  return null;
}
