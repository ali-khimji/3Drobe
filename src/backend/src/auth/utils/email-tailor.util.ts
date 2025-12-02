import * as nodemailer from 'nodemailer';

export async function sendTailorAccountEmail(to: string, password: string, adminName: string) {
  const loginUrl = `${process.env.FRONTEND_URL || 'https://3drobe.com'}/login`;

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
    subject: 'Your Tailor Account Has Been Created',
    html: `
      <h2>Welcome to 3Drobe!</h2>
      <p>An administrator (${adminName}) has created a tailor account for you.</p>
      
      <h3>Your Account Details:</h3>
      <p><strong>Email:</strong> ${to}</p>
      <p><strong>Temporary Password:</strong> ${password}</p>
      
      <p>Please login and change your password immediately.</p>
      <a href="${loginUrl}" target="_blank" style="display: inline-block; padding: 10px 20px; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 5px;">Login Now</a>
      
      <p style="margin-top: 20px; color: #666;">For security reasons, please change your password after your first login.</p>
    `,
  });
}
