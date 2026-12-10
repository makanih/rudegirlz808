// TEMPORARY: sends one test vendor email to the shop's own inbox. Delete after testing.
import { sendVendorEmail } from "../lib/vendor-email.mjs";
export default async (req) => {
  if (new URL(req.url).searchParams.get("k") !== "rg808test1210") return new Response("no", { status: 404 });
  const errs = []; const orig = console.error; console.error = (...a) => { errs.push(a.map(String).join(" ")); orig(...a); };
  await sendVendorEmail({ payment_link: "plink_1UlEcZBKeJpHexfIMwYCPKsJ", customer_details: { email: "rudegirlz808@gmail.com", name: "Test" } });
  console.error = orig;
  return new Response(errs.length ? "FAILED: " + errs.join(" | ") : "SENT");
};
export const config = { path: "/api/vendor-test" };
