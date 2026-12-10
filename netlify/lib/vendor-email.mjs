// Emails vendor info to people who buy a vendor on rudegirlz808.com.
// Called from stripe-webhook.mjs. Sends from rudegirlz808@gmail.com through Gmail.
//
// Netlify settings it needs (kept secret, NOT in this public repo):
//   GMAIL_APP_PASSWORD – 16-letter Google app password for rudegirlz808@gmail.com
//   VENDOR_CLOTHES, VENDOR_BAGS, VENDOR_SHOES – the vendor info each buyer gets

import tls from "node:tls";

const SHOP = "rudegirlz808@gmail.com"; // replies go here
const fromAddr = () => (process.env.GMAIL_USER || SHOP).trim();

// Stripe payment link id -> which vendor
export const VENDOR_LINKS = {
  plink_1UlEcaBKeJpHexfIDFPoJ2ce: { key: "VENDOR_CLOTHES", label: "Clothes Vendor" },
  plink_1UlEcZBKeJpHexfI2c2SYIfS: { key: "VENDOR_BAGS", label: "Bags Vendor" },
  plink_1UlEcZBKeJpHexfIMwYCPKsJ: { key: "VENDOR_SHOES", label: "Shoes Vendor" },
  // $35 bundle: gets all three
  plink_1UlGcfBKeJpHexfINPZMi43q: { keys: [["Clothes", "VENDOR_CLOTHES"], ["Bags", "VENDOR_BAGS"], ["Shoes", "VENDOR_SHOES"]], label: "Everything Vendor Bundle" },
};

// Minimal SMTP client for Gmail (port 465, TLS). No extra packages needed.
function smtpSend({ user, pass, to, subject, text }) {
  return new Promise((resolve, reject) => {
    const sock = tls.connect(465, "smtp.gmail.com", { servername: "smtp.gmail.com" });
    sock.setEncoding("utf8");
    sock.setTimeout(15000, () => { sock.destroy(); reject(new Error("SMTP timeout")); });
    let buf = "";
    const b64 = (s) => Buffer.from(s, "utf8").toString("base64");
    const date = new Date().toUTCString();
    const msg = [
      `From: RudeGirlz808 <${user}>`,
      `Reply-To: <${SHOP}>`,
      `To: <${to}>`,
      `Subject: =?UTF-8?B?${b64(subject)}?=`,
      `Date: ${date}`,
      `Message-ID: <${Date.now()}.${Math.random().toString(36).slice(2)}@rudegirlz808.com>`,
      "MIME-Version: 1.0",
      "Content-Type: text/plain; charset=UTF-8",
      "Content-Transfer-Encoding: base64",
      "",
      b64(text).replace(/.{1,76}/g, "$&\r\n"),
    ].join("\r\n");
    const steps = [
      [220, "EHLO rudegirlz808.com"],
      [250, `AUTH PLAIN ${b64(`\0${user}\0${pass}`)}`],
      [235, `MAIL FROM:<${user}>`],
      [250, `RCPT TO:<${to}>`],
      [250, "DATA"],
      [354, `${msg}\r\n.`],
      [250, "QUIT"],
    ];
    let i = 0;
    sock.on("data", (chunk) => {
      buf += chunk;
      // wait for a complete reply (last line is "NNN text")
      const lines = buf.split("\r\n").filter(Boolean);
      const last = lines[lines.length - 1];
      if (!buf.endsWith("\r\n") || !/^\d{3} /.test(last)) return;
      buf = "";
      const code = Number(last.slice(0, 3));
      if (i >= steps.length) { sock.end(); return resolve(true); }
      const [want, cmd] = steps[i];
      if (code !== want) { sock.destroy(); return reject(new Error(`SMTP ${code}: ${last.slice(0, 120)}`)); }
      i++;
      sock.write(cmd + "\r\n");
      if (i === steps.length) { /* QUIT sent */ }
    });
    sock.on("end", () => resolve(true));
    sock.on("error", reject);
  });
}

// Returns true if this checkout was a vendor purchase (email attempted).
export async function sendVendorEmail(session) {
  const v = VENDOR_LINKS[session.payment_link];
  if (!v) return false;
  const c = session.customer_details || {};
  const to = c.email;
  const info = v.keys
    ? v.keys.map(([name, k]) => process.env[k] ? `${name.toUpperCase()} VENDOR\n${process.env[k]}` : "").filter(Boolean).join("\n\n")
    : process.env[v.key];
  const pass = (process.env.GMAIL_PASSKEY || process.env.GMAIL_PASSWORD || process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
  if (!to || !info || (!pass && !process.env.VENDOR_MAIL_URL)) {
    console.error("vendor email skipped:", { to: !!to, info: !!info, pass: !!pass });
    return true;
  }
  const first = String(c.name || "").trim().split(/\s+/)[0];
  const text =
`Aloha${first ? " " + first : ""}!

Mahalo for buying the ${v.label} from RudeGirlz808 💚 Here's your vendor info:

${info}

How to order:
1. Text ${v.keys ? "each" : "that"} number on WhatsApp.
2. Start your message with "Kani sent me".
3. Tell them what you're looking for (and ask for pictures + prices).

Questions? Just reply to this email.

RudeGirlz808
@rudegirlz808 on TikTok & Instagram`;
  // Preferred: Apps Script web app in the shop's Gmail (no password needed)
  if (process.env.VENDOR_MAIL_URL) {
    try {
      const r = await fetch(process.env.VENDOR_MAIL_URL, {
        method: "POST",
        headers: { "content-type": "text/plain" },
        body: JSON.stringify({ secret: process.env.VENDOR_MAIL_SECRET, to, subject: `Your ${v.label} info 💚`, text }),
        redirect: "follow",
      });
      const out = (await r.text()).slice(0, 200);
      if (/^SENT/.test(out)) console.log("vendor email sent:", v.label, to);
      else console.error("vendor email failed:", r.status, out);
    } catch (e) { console.error("vendor email failed:", e.message); }
    return true;
  }
  try {
    await smtpSend({ user: fromAddr(), pass, to, subject: `Your ${v.label} info 💚`, text });
    console.log("vendor email sent:", v.label, to);
  } catch (e) {
    console.error("vendor email failed:", e.message);
  }
  return true;
}
