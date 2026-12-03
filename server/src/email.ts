import nodemailer from 'nodemailer';

// Sends customer emails through Resend. Does nothing until RESEND_API_KEY is set in .env.
// Emails never include card details or passwords.

function escape(text: string): string {
  return text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);
}

export function naira(kobo: number): string {
  return '₦' + Math.round(kobo / 100).toLocaleString('en-NG');
}

// Sends through the business Gmail account (SMTP) when it is set up, otherwise through Resend.
// Splits "Name <email>" into its parts.
function parseFrom(from: string): { name: string; email: string } {
  const m = from.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  return m ? { name: m[1].replace(/"/g, ''), email: m[2] } : { name: 'Success Luxury Hair', email: from.trim() };
}

export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  const from = process.env.EMAIL_FROM ?? 'Success Luxury Hair <onboarding@resend.dev>';
  const brevoKey = process.env.BREVO_API_KEY;
  if (brevoKey) {
    try {
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': brevoKey, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ sender: parseFrom(from), to: [{ email: to }], subject, htmlContent: html }),
      });
      if (res.ok) return true;
    } catch {
      // fall through to the next option
    }
  }
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = (process.env.SMTP_PASS ?? '').replace(/\s+/g, '');
  if (smtpUser && smtpPass) {
    try {
      const transporter = nodemailer.createTransport({ service: 'gmail', auth: { user: smtpUser, pass: smtpPass } });
      await transporter.sendMail({ from, to, subject, html });
      return true;
    } catch {
      return false;
    }
  }
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to, subject, html }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function orderPlacedEmail(order: { orderNumber: string; customerName: string; totalKobo: number }): string {
  return `<p>Hello ${escape(order.customerName)},</p>
<p>Thank you for your order <strong>${escape(order.orderNumber)}</strong>. The total is <strong>${naira(order.totalKobo)}</strong>.</p>
<p>Please transfer the total to:<br>
Bank: ${escape(process.env.BANK_NAME ?? '')}<br>
Account name: ${escape(process.env.BANK_ACCOUNT_NAME ?? '')}<br>
Account number: ${escape(process.env.BANK_ACCOUNT_NUMBER ?? '')}</p>
<p>We will confirm your order once we see the transfer.</p>
<p>Success Luxury Hair</p>`;
}

export function orderStatusEmail(order: { orderNumber: string; customerName: string }, statusLabel: string): string {
  return `<p>Hello ${escape(order.customerName)},</p>
<p>Your order <strong>${escape(order.orderNumber)}</strong> is now: <strong>${escape(statusLabel)}</strong>.</p>
<p>Thank you for shopping with Success Luxury Hair.</p>`;
}
