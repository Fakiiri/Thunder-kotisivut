// Jaettu Open Graph -kuvan metatieto sivuston www-osoitteella.
// Ilman www:tä oleva osoite ohjaa etusivulle, joten Facebook ei saisi kuvaa.
export const SITE_URL = "https://www.thunderkustannus.fi";
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png`;

// og:image:type/width/height oikealle kuvalle. Oletuskuva on PNG 1200x630; muulle kuvalle tyyppi
// päätellään tiedostopäätteestä ja mitat jätetään pois (tyhjä arvo), ellei sivu anna niitä.
export function ogImageMeta(ogImage: string, type?: string, width?: number, height?: number) {
  const isDefault = ogImage === DEFAULT_OG_IMAGE;
  const ext = ogImage.split("?")[0].split(".").pop()?.toLowerCase();
  const guessed =
    ext === "jpg" || ext === "jpeg" ? "image/jpeg" : ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "";
  return {
    "og:image:type": type || (isDefault ? "image/png" : guessed),
    "og:image:width": width ? String(width) : isDefault ? "1200" : "",
    "og:image:height": height ? String(height) : isDefault ? "630" : "",
  };
}
