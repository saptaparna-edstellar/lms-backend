const nodemailer = require("nodemailer");

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (process.env.SMTP_HOST) {
    transporter = nodemailer.createTransport({
      host:   process.env.SMTP_HOST,
      port:   parseInt(process.env.SMTP_PORT || "587"),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  } else {
    // Dev fallback: log emails to console instead of sending
    transporter = {
      sendMail: async (opts) => {
        console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
        console.log("📧  EMAIL (no SMTP configured — dev mode)");
        console.log(`    To:      ${opts.to}`);
        console.log(`    Subject: ${opts.subject}`);
        console.log(`    Body:    ${opts.text}`);
        console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");
        return { messageId: "dev-" + Date.now() };
      },
    };
  }

  return transporter;
}

async function sendOtpEmail(to, name, otp) {
  const t = getTransporter();
  const from = process.env.SMTP_FROM || '"EduSync LMS" <noreply@edusync.com>';

  await t.sendMail({
    from,
    to,
    subject: `Your EduSync login code: ${otp}`,
    text: `Hi ${name},\n\nYour one-time login code is:\n\n    ${otp}\n\nThis code expires in 10 minutes. Do not share it with anyone.\n\nIf you did not request this, you can safely ignore this email.\n\n— EduSync LMS`,
    html: `
      <div style="font-family:sans-serif;max-width:480px;margin:0 auto;padding:32px 24px;background:#f8fafc;border-radius:12px;">
        <h2 style="color:#3730a3;margin:0 0 8px">EduSync LMS</h2>
        <p style="color:#475569;margin:0 0 24px">Hi ${name}, here is your login code:</p>
        <div style="background:#fff;border:2px solid #e0e7ff;border-radius:12px;padding:24px;text-align:center;margin-bottom:24px;">
          <span style="font-size:40px;font-weight:700;letter-spacing:12px;color:#3730a3;">${otp}</span>
        </div>
        <p style="color:#64748b;font-size:13px;margin:0 0 8px">This code expires in <strong>10 minutes</strong>.</p>
        <p style="color:#94a3b8;font-size:12px;margin:0">If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  });
}

module.exports = { sendOtpEmail };
