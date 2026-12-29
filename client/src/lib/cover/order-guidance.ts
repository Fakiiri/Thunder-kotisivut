import { orderCustomerSchema, type OrderCustomer } from "@shared/manuscript";

export const customerLabels: Record<keyof OrderCustomer, string> = {
  name: "Nimi",
  email: "Sähköpostiosoite",
  phone: "Puhelin",
  address: "Katuosoite",
  postal: "Postinumero",
  city: "Postitoimipaikka",
};

export function customerErrors(customer: OrderCustomer) {
  const result = orderCustomerSchema.safeParse(customer);
  const errors: Partial<Record<keyof OrderCustomer, string>> = {};
  if (!result.success)
    for (const issue of result.error.issues) {
      const key = issue.path[0] as keyof OrderCustomer;
      errors[key] = !customer[key]?.trim()
        ? `Täytä ${customerLabels[key].toLocaleLowerCase("fi")}.`
        : key === "email"
          ? "Kirjoita toimiva sähköpostiosoite, esimerkiksi nimi@esimerkki.fi."
          : key === "postal"
            ? "Kirjoita viisinumeroinen postinumero."
            : `Tarkista ${customerLabels[key].toLocaleLowerCase("fi")}.`;
    }
  return errors;
}

export function orderIssues({
  customer,
  fileReady,
  checking,
  hasFile,
  accepted,
  title,
  author,
}: {
  customer: OrderCustomer;
  fileReady: boolean;
  checking: boolean;
  hasFile: boolean;
  accepted: boolean;
  title: string;
  author: string;
}) {
  const issues: { id: string; message: string }[] = [];
  if (!title.trim() || !author.trim())
    issues.push({
      id: "kannen-muokkaus",
      message: "Täytä kannen kirjan nimi ja tekijän nimi.",
    });
  if (!fileReady)
    issues.push({
      id: "tilaus-kasikirjoitus",
      message: checking
        ? "Odota käsikirjoituksen tarkistuksen valmistumista."
        : hasFile
          ? "Liitä käsikirjoitus uudelleen muuttuneiden kirjatietojen tarkistamiseksi."
          : "Liitä kirjan sisäsivut: PDF- tai Word-tiedosto (.docx). Pelkkä kansi ei riitä.",
    });
  for (const [key, message] of Object.entries(customerErrors(customer)))
    issues.push({ id: `tilaus-${key}`, message });
  if (!accepted)
    issues.push({
      id: "tilaus-hyvaksynta",
      message: "Tarkista aineisto ja hyväksy tilauksen ehdot.",
    });
  return issues;
}
