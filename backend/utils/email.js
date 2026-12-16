import tls from "tls";
import dotenv from "dotenv";

dotenv.config({ path: [".env.local", ".env"] });

const STORE_NAME = process.env.STORE_NAME || "Harif Wear";

/**
 * Built-in zero-dependency SMTPS (implicit TLS on port 465, e.g. smtp.gmail.com)
 * fallback so Gmail App Password works even without installing nodemailer.
 */
const sendViaNativeTlsSmtp = ({
  host,
  port,
  user,
  pass,
  fromHeader,
  envelopeFrom,
  to,
  subject,
  html,
}) =>
  new Promise((resolve, reject) => {
    const socket = tls.connect(
      { host, port, servername: host },
      () => {
        // Connected over TLS; wait for 220 server greeting
      }
    );

    socket.setEncoding("utf8");
    socket.setTimeout(15000);

    const encodedSubject = `=?UTF-8?B?${Buffer.from(subject, "utf8").toString(
      "base64"
    )}?=`;
    const bodyBase64 =
      Buffer.from(html, "utf8")
        .toString("base64")
        .match(/.{1,76}/g)
        ?.join("\r\n") || "";

    const mimeMessage = [
      `From: ${fromHeader}`,
      `To: <${to}>`,
      `Subject: ${encodedSubject}`,
      `Date: ${new Date().toUTCString()}`,
      "MIME-Version: 1.0",
      "Content-Type: text/html; charset=UTF-8",
      "Content-Transfer-Encoding: base64",
      "",
      bodyBase64,
      ".",
    ].join("\r\n");

    const steps = [
      { expect: "220", send: `EHLO localhost` },
      { expect: "250", send: "AUTH LOGIN" },
      { expect: "334", send: Buffer.from(user, "utf8").toString("base64") },
      { expect: "334", send: Buffer.from(pass, "utf8").toString("base64") },
      { expect: "235", send: `MAIL FROM:<${envelopeFrom}>` },
      { expect: "250", send: `RCPT TO:<${to}>` },
      { expect: "250", send: "DATA" },
      { expect: "354", send: mimeMessage },
      { expect: "250", send: "QUIT" },
    ];

    let stepIdx = 0;
    let buffer = "";

    socket.on("data", (chunk) => {
      buffer += chunk;
      const lines = buffer.split("\r\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line) continue;
        // Multi-line SMTP responses have '-' at index 3 (e.g. "250-SIZE..."); wait for final "250 ..."
        if (line.length >= 4 && line[3] === "-") continue;

        if (stepIdx >= steps.length) {
          socket.end();
          return resolve();
        }

        const current = steps[stepIdx];
        if (!line.startsWith(current.expect)) {
          socket.destroy();
          return reject(new Error(`SMTP error: ${line}`));
        }

        stepIdx += 1;
        socket.write(`${current.send}\r\n`);
        if (stepIdx >= steps.length) {
          socket.end();
          return resolve();
        }
      }
    });

    socket.on("timeout", () => {
      socket.destroy();
      reject(new Error("SMTP connection timed out"));
    });

    socket.on("error", (err) => {
      reject(err);
    });
  });

/**
 * Low-level email sender supporting:
 * 1. SMTP (nodemailer if installed, or built-in Node TLS SMTPS on port 465 such as Gmail)
 * 2. Resend HTTP API (RESEND_API_KEY)
 * 3. Console preview fallback if credentials are not configured yet
 */
export const sendEmail = async ({ to, subject, html, text }) => {
  if (!to) {
    console.warn("[Email] Skipped sending email: recipient address missing.");
    return { sent: false, reason: "missing_recipient" };
  }

  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const smtpHost = process.env.SMTP_HOST || "smtp.gmail.com";
  const smtpPort = Number(process.env.SMTP_PORT) || 465;
  const senderEmail = process.env.EMAIL_FROM_ADDRESS || smtpUser || "harifwear@gmail.com";
  const fromAddress =
    process.env.EMAIL_FROM || `${STORE_NAME} <${senderEmail}>`;

  // Option 1: Google Apps Script / HTTPS Email Webhook (100% free, no phone verification, sends from harifwear@gmail.com over HTTPS)
  if (process.env.EMAIL_WEBHOOK_URL) {
    try {
      const response = await fetch(process.env.EMAIL_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        redirect: "follow",
        body: JSON.stringify({
          secret: process.env.EMAIL_WEBHOOK_SECRET || "",
          to,
          subject,
          html,
          text,
          fromName: STORE_NAME,
        }),
      });

      const bodyText = await response.text();
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${bodyText.slice(0, 200)}`);
      }

      let parsed;
      try {
        parsed = JSON.parse(bodyText);
      } catch {
        throw new Error(
          `Webhook returned non-JSON (check Apps Script "Who has access: Anyone" and /exec URL): ${bodyText
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 160)}`
        );
      }

      if (!parsed?.ok) {
        throw new Error(parsed?.error || "Webhook returned ok: false");
      }

      console.log(`[Email] Sent "${subject}" via Email Webhook to ${to}`);
      return { sent: true };
    } catch (err) {
      console.error(`[Email] Email Webhook failed for ${to}:`, err.message);
      return { sent: false, reason: err.message };
    }
  }

  // Option 2: Brevo HTTP API (works over HTTPS, no custom domain needed)
  if (process.env.BREVO_API_KEY) {
    try {
      const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: {
          "api-key": process.env.BREVO_API_KEY,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          sender: { name: STORE_NAME, email: senderEmail },
          to: [{ email: to }],
          subject,
          htmlContent: html,
          textContent: text,
        }),
      });

      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(errBody);
      }

      console.log(`[Email] Sent "${subject}" via Brevo to ${to}`);
      return { sent: true };
    } catch (err) {
      console.error(`[Email] Brevo failed for ${to}:`, err.message);
      return { sent: false, reason: err.message };
    }
  }

  // Option 2: Resend REST API (if RESEND_API_KEY is configured)
  if (process.env.RESEND_API_KEY) {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from:
            process.env.EMAIL_FROM || `${STORE_NAME} <onboarding@resend.dev>`,
          to: [to],
          subject,
          html,
          text,
        }),
      });

      if (!response.ok) {
        const errBody = await response.text();
        throw new Error(errBody);
      }

      console.log(`[Email] Sent "${subject}" via Resend to ${to}`);
      return { sent: true };
    } catch (err) {
      console.error(`[Email] Resend failed for ${to}:`, err.message);
      return { sent: false, reason: err.message };
    }
  }

  // Option 3: SMTP (Gmail App Password or custom SMTP — works locally; blocked on some Render free instances)
  if (smtpUser && smtpPass) {
    try {
      let sentViaNodemailer = false;
      try {
        const nodemailerModule = await import("nodemailer");
        const nodemailer = nodemailerModule.default || nodemailerModule;
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpPort === 465,
          auth: { user: smtpUser, pass: smtpPass },
        });
        await transporter.sendMail({
          from: fromAddress,
          to,
          subject,
          text,
          html,
        });
        sentViaNodemailer = true;
      } catch (importOrSendErr) {
        if (importOrSendErr.code !== "ERR_MODULE_NOT_FOUND") {
          throw importOrSendErr;
        }
      }

      if (!sentViaNodemailer) {
        await sendViaNativeTlsSmtp({
          host: smtpHost,
          port: 465,
          user: smtpUser,
          pass: smtpPass.replace(/\s+/g, ""),
          fromHeader: fromAddress,
          envelopeFrom: smtpUser,
          to,
          subject,
          html,
        });
      }

      console.log(`[Email] Sent "${subject}" to ${to}`);
      return { sent: true };
    } catch (err) {
      console.error(`[Email] SMTP send failed for ${to}:`, err.message);
      return { sent: false, reason: err.message };
    }
  }

  // Fallback preview when SMTP_USER / SMTP_PASS are not yet set in backend/.env
  console.warn(
    `[Email Preview — set SMTP_USER & SMTP_PASS in backend/.env to send real emails]\n  To: ${to}\n  Subject: ${subject}\n  Message: ${text}`
  );
  return { sent: false, reason: "smtp_not_configured" };
};

const renderProductsListHtml = (products = []) => {
  if (!products.length) return "";
  const rows = products
    .map(
      (p) =>
        `<tr>
          <td style="padding:8px 0;border-bottom:1px solid #eee;">${
            p.name || "Item"
          }</td>
          <td style="padding:8px 12px;border-bottom:1px solid #eee;text-align:center;">x${
            p.quantity || 1
          }</td>
          <td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;">${(
            Number(p.price || 0) * Number(p.quantity || 1)
          ).toFixed(2)} Birr</td>
        </tr>`
    )
    .join("");

  return `<table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">
    <thead>
      <tr style="color:#666;text-align:left;border-bottom:2px solid #ea580c;">
        <th style="padding-bottom:6px;">Item</th>
        <th style="padding-bottom:6px;text-align:center;">Qty</th>
        <th style="padding-bottom:6px;text-align:right;">Subtotal</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>`;
};

export const sendPaymentVerifiedEmail = async ({
  to,
  customerName,
  orderId,
  products = [],
  totalAmount,
  alsoShipped = false,
}) => {
  const greeting = customerName ? `Hi ${customerName},` : "Hello,";
  const subject = alsoShipped
    ? `${STORE_NAME} — Payment Verified & Order #${orderId} Shipped!`
    : `${STORE_NAME} — Payment Verified for Order #${orderId}`;

  const shippingNote = alsoShipped
    ? "Great news! Your order has also been packed and <strong>shipped</strong> to your delivery address."
    : "Your order is now being prepared. We will send you another email as soon as your order is <strong>shipped</strong>.";

  const totalLine =
    totalAmount !== undefined && totalAmount > 0
      ? `<p style="font-size:16px;font-weight:bold;color:#ea580c;">Total Verified: ${Number(
          totalAmount
        ).toFixed(2)} Birr</p>`
      : "";

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px;color:#111827;">
      <h2 style="color:#ea580c;margin-top:0;">${
        alsoShipped ? "Payment Verified & Order Shipped!" : "Payment Verified!"
      }</h2>
      <p>${greeting}</p>
      <p>Your payment for <strong>Order #${orderId}</strong> has been verified and approved by our team.</p>
      ${renderProductsListHtml(products)}
      ${totalLine}
      <p style="background:#fff7ed;padding:12px;border-left:4px solid #ea580c;border-radius:4px;">
        ${shippingNote}
      </p>
      <p style="font-size:13px;color:#6b7280;margin-top:24px;">Thank you for shopping with ${STORE_NAME}!</p>
    </div>
  `;

  const text = `${greeting}\n\nYour payment for Order #${orderId} has been verified and approved.${
    alsoShipped
      ? " Your order has also been shipped!"
      : " You will receive another email once your order is shipped."
  }\n\nThank you for shopping with ${STORE_NAME}!`;

  return sendEmail({ to, subject, html, text });
};

export const sendOrderShippedEmail = async ({
  to,
  customerName,
  orderId,
  products = [],
  address = "",
  isCustomOrder = false,
  quotedPrice,
}) => {
  const greeting = customerName ? `Hi ${customerName},` : "Hello,";
  const orderLabel = isCustomOrder
    ? `Custom Order #${orderId}`
    : `Order #${orderId}`;
  const subject = `${STORE_NAME} — Your ${orderLabel} Has Been Shipped!`;

  const priceBlock =
    isCustomOrder && quotedPrice
      ? `<p style="font-size:15px;font-weight:bold;color:#ea580c;">Approved Price: ${Number(
          quotedPrice
        ).toFixed(2)} Birr</p>`
      : "";

  const addressBlock = address
    ? `<p style="font-size:14px;"><strong>Delivery Address:</strong> ${address}</p>`
    : "";

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px;color:#111827;">
      <h2 style="color:#ea580c;margin-top:0;">Your Order Is On the Way!</h2>
      <p>${greeting}</p>
      <p>Good news! Your <strong>${orderLabel}</strong> has been shipped and is on its way to you.</p>
      ${renderProductsListHtml(products)}
      ${priceBlock}
      ${addressBlock}
      <p style="font-size:13px;color:#6b7280;margin-top:24px;">Thank you for shopping with ${STORE_NAME}!</p>
    </div>
  `;

  const text = `${greeting}\n\nYour ${orderLabel} has been shipped and is on its way${
    address ? ` to ${address}` : ""
  }!\n\nThank you for shopping with ${STORE_NAME}!`;

  return sendEmail({ to, subject, html, text });
};

export const sendReceiptRejectedEmail = async ({
  to,
  customerName,
  orderId,
}) => {
  const greeting = customerName ? `Hi ${customerName},` : "Hello,";
  const subject = `${STORE_NAME} — Payment Receipt Issue for Order #${orderId}`;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px;color:#111827;">
      <h2 style="color:#dc2626;margin-top:0;">Payment Receipt Could Not Be Verified</h2>
      <p>${greeting}</p>
      <p>Unfortunately, we could not verify the payment receipt uploaded for <strong>Order #${orderId}</strong>, and the order has been cancelled.</p>
      <p>If you believe this is a mistake, please contact us at <a href="mailto:harifwear@gmail.com">harifwear@gmail.com</a> or place a new order with a clear photo of your receipt.</p>
      <p style="font-size:13px;color:#6b7280;margin-top:24px;">— ${STORE_NAME}</p>
    </div>
  `;

  const text = `${greeting}\n\nWe could not verify the payment receipt uploaded for Order #${orderId}, and the order has been cancelled. Please contact harifwear@gmail.com if you need assistance.`;

  return sendEmail({ to, subject, html, text });
};
