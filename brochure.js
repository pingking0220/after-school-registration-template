// 選用：若想讓特定 PDF 直接由 GitHub Pages 以 HTTPS 開啟（而非轉成 Blob 下載），
// 可把 PDF 放進 brochures/ 並將其 SHA-256 與相對路徑填在下方。
const publishedBrochure = {
  sha256: "",
  path: ""
};

export async function setBrochureLink(link, path, name = "招生簡章.pdf") {
  if (link.dataset.objectUrl) URL.revokeObjectURL(link.dataset.objectUrl);
  delete link.dataset.objectUrl;
  link.removeAttribute("download");
  link.removeAttribute("href");
  link.target = "_blank";

  if (!path) return;

  if (/^data:[^,]*;base64,/i.test(path)) {
    let bytes;
    try {
      bytes = Uint8Array.from(atob(path.slice(path.indexOf(",") + 1)), (char) => char.charCodeAt(0));
    } catch {
      return;
    }
    if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") return;

    if (publishedBrochure.sha256 && publishedBrochure.path && globalThis.crypto?.subtle) {
      const hash = await crypto.subtle.digest("SHA-256", bytes);
      const hex = Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
      if (hex === publishedBrochure.sha256) {
        link.href = publishedBrochure.path;
        return;
      }
    }

    const objectUrl = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
    link.dataset.objectUrl = objectUrl;
    link.href = objectUrl;
    link.download = name;
    link.removeAttribute("target");
    return;
  }

  try {
    const url = new URL(path, document.baseURI);
    if (["https:", "http:"].includes(url.protocol)) link.href = url.href;
  } catch {
    // An invalid address leaves the link unavailable.
  }
}
