import * as nodemailer from 'nodemailer';

export async function sendVerificationEmail(to: string, token: string) {
  const verifyUrl = `${process.env.BACKEND_URL}/auth/verify-email?token=${token}`;

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: `"3Drobe" <${process.env.EMAIL_USER}>`,
    to,
    subject: 'Verify Your Email',
    html: `
      <h2>Verify Your Email</h2>
      <p>Click the link below to verify your account:</p>
      <a href="${verifyUrl}" target="_blank">${verifyUrl}</a>
    `,
  });
}
