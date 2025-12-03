import * as nodemailer from 'nodemailer';

export async function sendOrderCreatedEmailToTailor(
  tailorEmail: string,
  tailorName: string,
  customerName: string,
  suitName: string,
  orderId: string,
  totalPrice: number,
) {
  const orderUrl = `${process.env.FRONTEND_URL || 'https://3drobe.com'}/orders/${orderId}`;

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: `"3Drobe" <${process.env.EMAIL_USER}>`,
    to: tailorEmail,
    subject: 'New Order Received!',
    html: `
      <h2>Hello ${tailorName}!</h2>
      <p>You have received a new order from <strong>${customerName}</strong>.</p>
      
      <h3>Order Details:</h3>
      <p><strong>Suit:</strong> ${suitName}</p>
      <p><strong>Total Price:</strong> $${totalPrice.toFixed(2)}</p>
      <p><strong>Order ID:</strong> ${orderId}</p>
      
      <a href="${orderUrl}" target="_blank" style="display: inline-block; padding: 10px 20px; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 5px; margin-top: 15px;">View Order Details</a>
      
      <p style="margin-top: 20px; color: #666;">Please review and confirm the order at your earliest convenience.</p>
    `,
  });
}

export async function sendOrderCreatedEmailToCustomer(
  customerEmail: string,
  customerName: string,
  tailorName: string,
  suitName: string,
  orderId: string,
  totalPrice: number,
) {
  const orderUrl = `${process.env.FRONTEND_URL || 'https://3drobe.com'}/orders/${orderId}`;

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: `"3Drobe" <${process.env.EMAIL_USER}>`,
    to: customerEmail,
    subject: 'Order Confirmation - 3Drobe',
    html: `
      <h2>Thank you for your order, ${customerName}!</h2>
      <p>Your order has been successfully placed with <strong>${tailorName}</strong>.</p>
      
      <h3>Order Details:</h3>
      <p><strong>Suit:</strong> ${suitName}</p>
      <p><strong>Total Price:</strong> $${totalPrice.toFixed(2)}</p>
      <p><strong>Order ID:</strong> ${orderId}</p>
      <p><strong>Status:</strong> Pending Confirmation</p>
      
      <a href="${orderUrl}" target="_blank" style="display: inline-block; padding: 10px 20px; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 5px; margin-top: 15px;">Track Your Order</a>
      
      <p style="margin-top: 20px; color: #666;">You will receive updates as your order progresses.</p>
    `,
  });
}

export async function sendOrderStatusUpdateEmail(
  customerEmail: string,
  customerName: string,
  orderId: string,
  newStatus: string,
  tailorNotes?: string,
  estimatedDelivery?: Date,
) {
  const orderUrl = `${process.env.FRONTEND_URL || 'https://3drobe.com'}/orders/${orderId}`;
  
  const statusMessages = {
    confirmed: 'Your order has been confirmed and is being prepared.',
    'in-progress': 'Your suit is now being tailored.',
    ready: 'Great news! Your suit is ready for delivery.',
    completed: 'Your order has been completed. We hope you enjoy your new suit!',
    cancelled: 'Your order has been cancelled.',
  };

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  let additionalInfo = '';
  if (tailorNotes) {
    additionalInfo += `<p><strong>Tailor's Note:</strong> ${tailorNotes}</p>`;
  }
  if (estimatedDelivery) {
    additionalInfo += `<p><strong>Estimated Delivery:</strong> ${estimatedDelivery.toLocaleDateString()}</p>`;
  }

  await transporter.sendMail({
    from: `"3Drobe" <${process.env.EMAIL_USER}>`,
    to: customerEmail,
    subject: `Order Update - ${newStatus.charAt(0).toUpperCase() + newStatus.slice(1).replace('-', ' ')}`,
    html: `
      <h2>Hello ${customerName}!</h2>
      <p><strong>Order Status Update</strong></p>
      
      <p>${statusMessages[newStatus] || 'Your order status has been updated.'}</p>
      
      <p><strong>New Status:</strong> ${newStatus.charAt(0).toUpperCase() + newStatus.slice(1).replace('-', ' ')}</p>
      <p><strong>Order ID:</strong> ${orderId}</p>
      
      ${additionalInfo}
      
      <a href="${orderUrl}" target="_blank" style="display: inline-block; padding: 10px 20px; background-color: #4CAF50; color: white; text-decoration: none; border-radius: 5px; margin-top: 15px;">View Order Details</a>
    `,
  });
}
