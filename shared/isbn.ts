/** EAN-13, including the check digit. No external barcode service receives ISBNs. */
export function normalizeIsbn(value: string) {
  const isbn = value.replace(/[\s-]/g, "");
  if (
    !/^97[89]\d{10}$/.test(isbn) ||
    Array.from(isbn).reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0) %
      10 !==
      0
  )
    throw Error("Virheellinen ISBN-13-tunnus.");
  return isbn;
}
const L = [
  "0001101",
  "0011001",
  "0010011",
  "0111101",
  "0100011",
  "0110001",
  "0101111",
  "0111011",
  "0110111",
  "0001011",
];
const G = [
  "0100111",
  "0110011",
  "0011011",
  "0100001",
  "0011101",
  "0111001",
  "0000101",
  "0010001",
  "0001001",
  "0010111",
];
const PARITY = [
  "LLLLLL",
  "LLGLGG",
  "LLGGLG",
  "LLGGGL",
  "LGLLGG",
  "LGGLLG",
  "LGGGLL",
  "LGLGLG",
  "LGLGGL",
  "LGGLGL",
];
export function ean13Bits(value: string) {
  const n = normalizeIsbn(value),
    parity = PARITY[Number(n[0])];
  const left = Array.from(n.slice(1, 7))
    .map((d, i) => (parity[i] === "L" ? L : G)[Number(d)])
    .join("");
  const right = Array.from(n.slice(7))
    .map(d =>
      Array.from(L[Number(d)])
        .map(b => (b === "0" ? "1" : "0"))
        .join("")
    )
    .join("");
  return "101" + left + "01010" + right + "101";
}
/** Millimetres relative to the trimmed back cover. Shared by preview/preflight/export. */
export function isbnBox(width: number, height: number) {
  return { x: width - 45, y: height - 32, width: 40, height: 27 };
}
