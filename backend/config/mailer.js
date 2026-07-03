import nodemailer from 'nodemailer';

const isMailConfigured = !!(
  process.env.SMTP_HOST &&
  process.env.SMTP_PORT &&
  process.env.SMTP_USER &&
  process.env.SMTP_PASS
);

let transporter = null;

if (isMailConfigured) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
} else {
  console.warn('SMTP Mail server not configured. Mail will be printed to console.');
}

/**
 * Sends an email or prints it to console if mailer is unconfigured.
 * @param {Object} options 
 * @param {string} options.to 
 * @param {string} options.subject 
 * @param {string} options.html 
 */
export const sendEmail = async ({ to, subject, html }) => {
  if (isMailConfigured && transporter) {
    const mailOptions = {
      from: process.env.FROM_EMAIL || 'noreply@blogger.com',
      to,
      subject,
      html,
    };
    return await transporter.sendMail(mailOptions);
  } else {
    console.log('=============== SIMULATED EMAIL ===============');
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`HTML Body:\n${html}`);
    console.log('================================================');
    return { messageId: `simulated-id-${Date.now()}` };
  }
};
