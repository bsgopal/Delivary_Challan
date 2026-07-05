const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

/**
 * Send an email
 * @param {string} to - recipient email
 * @param {string} subject - email subject
 * @param {string} html - HTML body
 */
const sendEmail = async (to, subject, html) => {
  const mailOptions = {
    from: `"Delivery Challan ERP" <${process.env.EMAIL_FROM}>`,
    to,
    subject,
    html
  };
  return transporter.sendMail(mailOptions);
};

/**
 * Send OTP email
 */
const sendOTPEmail = async (to, otp, purpose = 'verification') => {
  const subject = `Your OTP for ${purpose} – Delivery Challan ERP`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #1565c0;">Delivery Challan ERP</h2>
      <p>Your OTP for <strong>${purpose}</strong> is:</p>
      <div style="background: #e3f2fd; border: 2px solid #1565c0; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0;">
        <span style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #1565c0;">${otp}</span>
      </div>
      <p style="color: #666;">This OTP expires in <strong>${process.env.OTP_EXPIRY_MINUTES || 10} minutes</strong>.</p>
      <p style="color: #999; font-size: 12px;">If you did not request this OTP, please ignore this email.</p>
    </div>
  `;
  return sendEmail(to, subject, html);
};

/**
 * Send licence expiry warning email
 */
const sendExpiryWarningEmail = async (to, companyName, daysLeft, expiryDate) => {
  const subject = `⚠️ Licence Expiring in ${daysLeft} Day(s) – Delivery Challan ERP`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #e65100;">⚠️ Licence Expiry Warning</h2>
      <p>Dear <strong>${companyName}</strong>,</p>
      <p>Your Delivery Challan ERP licence is expiring <strong>in ${daysLeft} day(s)</strong>.</p>
      <div style="background: #fff3e0; border: 2px solid #e65100; border-radius: 8px; padding: 16px; margin: 20px 0;">
        <p style="margin:0;"><strong>Expiry Date:</strong> ${new Date(expiryDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</p>
      </div>
      <p>Please contact the platform administrator to renew your licence before it expires to avoid service interruption.</p>
      <p style="color: #999; font-size: 12px;">Delivery Challan ERP – Automated Notification</p>
    </div>
  `;
  return sendEmail(to, subject, html);
};

/**
 * Send licence generated confirmation to platform owner
 */
const sendLicenceGeneratedEmail = async (ownerEmail, details) => {
  const subject = `Licence Generated – ${details.companyName}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <h2 style="color: #1565c0;">New Licence Generated</h2>
      <table style="width:100%; border-collapse: collapse; margin-top: 16px;">
        <tr><td style="padding:8px; border:1px solid #ddd; font-weight:bold;">Company Name</td><td style="padding:8px; border:1px solid #ddd;">${details.companyName}</td></tr>
        <tr><td style="padding:8px; border:1px solid #ddd; font-weight:bold;">Mobile</td><td style="padding:8px; border:1px solid #ddd;">${details.mobileNumber}</td></tr>
        <tr><td style="padding:8px; border:1px solid #ddd; font-weight:bold;">Email</td><td style="padding:8px; border:1px solid #ddd;">${details.email}</td></tr>
        <tr><td style="padding:8px; border:1px solid #ddd; font-weight:bold;">Admin Mobile</td><td style="padding:8px; border:1px solid #ddd;">${details.adminMobile}</td></tr>
        <tr><td style="padding:8px; border:1px solid #ddd; font-weight:bold;">Validity</td><td style="padding:8px; border:1px solid #ddd;">${details.validityDays} days</td></tr>
        <tr><td style="padding:8px; border:1px solid #ddd; font-weight:bold;">Amount Collected</td><td style="padding:8px; border:1px solid #ddd;">₹${details.amount}</td></tr>
      </table>
      <div style="background: #e8f5e9; border: 1px solid #4caf50; border-radius: 8px; padding: 12px; margin: 16px 0; word-break: break-all;">
        <p style="margin:0; font-size:11px; font-family:monospace;"><strong>Licence Token:</strong><br>${details.licenceToken}</p>
      </div>
    </div>
  `;
  return sendEmail(ownerEmail, subject, html);
};

module.exports = { sendEmail, sendOTPEmail, sendExpiryWarningEmail, sendLicenceGeneratedEmail };
