import { describe, expect, it } from "vitest";
import {
  customerErrors,
  orderIssues,
} from "../../client/src/lib/cover/order-guidance";

const customer = {
  name: "Test Author",
  email: "test@example.com",
  phone: "",
  address: "Test road 1",
  postal: "00100",
  city: "Helsinki",
};
const complete = {
  customer,
  fileReady: true,
  hasFile: true,
  checking: false,
  accepted: true,
  title: "Test book",
  author: "Test Author",
};
describe("order completion guidance", () => {
  it("shows every missing section together, including the manuscript before customer fields", () => {
    const issues = orderIssues({
      ...complete,
      customer: {
        name: "",
        email: "",
        phone: "",
        address: "",
        postal: "",
        city: "",
      },
      title: "",
      author: "",
      fileReady: false,
      hasFile: false,
      accepted: false,
    });
    expect(issues.map(x => x.id)).toEqual([
      "kannen-muokkaus",
      "tilaus-kasikirjoitus",
      "tilaus-name",
      "tilaus-email",
      "tilaus-address",
      "tilaus-postal",
      "tilaus-city",
      "tilaus-hyvaksynta",
    ]);
    expect(issues[1].message).toContain("Pelkkä kansi ei riitä");
  });
  it("accepts a complete order with no optional phone", () =>
    expect(orderIssues(complete)).toEqual([]));
  it("distinguishes invalid values from missing values and checks whitespace", () => {
    expect(
      customerErrors({ ...customer, email: "broken", postal: "12", name: "  " })
    ).toMatchObject({
      email: expect.stringContaining("nimi@esimerkki.fi"),
      postal: expect.stringContaining("viisinumeroinen"),
      name: "Täytä nimi.",
    });
  });
  it("keeps a changed or checking manuscript unresolved", () => {
    expect(orderIssues({ ...complete, fileReady: false })[0].message).toContain(
      "uudelleen"
    );
    expect(
      orderIssues({ ...complete, fileReady: false, checking: true })[0].message
    ).toContain("Odota");
  });
});
