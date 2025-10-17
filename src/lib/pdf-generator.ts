/**
 * Invoice PDF Generator using jsPDF and jsPDF-AutoTable
 * Generates professional branded PDF invoices with company logo, line items, calculations,
 * payment history, terms, QR codes, and watermarks.
 */

import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import QRCode from 'qrcode';
import { COMPANY_INFO } from '@/lib/company-info';
import { logger } from '@/lib/logger';
import type { InvoiceData } from '@/lib/pdf/invoice-generator';

// Extend jsPDF type to include autoTable
declare module 'jspdf' {
  interface jsPDF {
    autoTable: typeof autoTable;
    lastAutoTable?: {
      finalY: number;
    };
  }
}

export interface PDFGenerationOptions {
  includePaymentHistory?: boolean;
  includeQRCode?: boolean;
  addWatermark?: boolean;
  format?: 'download' | 'blob' | 'datauri';
}

export interface PaymentHistoryItem {
  id: string;
  payment_date: string;
  amount: number;
  payment_method: string;
  reference?: string;
}

/**
 * Generate invoice PDF with jsPDF
 */
export async function generateInvoicePDF(
  data: InvoiceData,
  paymentHistory?: PaymentHistoryItem[],
  options: PDFGenerationOptions = {}
): Promise<jsPDF | Blob | string> {
  const {
    includePaymentHistory = true,
    includeQRCode = true,
    addWatermark = true,
    format = 'blob',
  } = options;

  const { invoice, customer, address, items } = data;
  const balanceDue = invoice.total - invoice.amount_paid;
  const isOverdue = checkIfOverdue(invoice.due_date, invoice.status);
  const isPaid = invoice.status === 'paid';

  // Create PDF document (A4 size)
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  let yPos = margin;

  // Add watermark for unpaid/overdue invoices
  if (addWatermark && !isPaid && isOverdue) {
    addPastDueWatermark(doc, pageWidth, pageHeight);
  } else if (addWatermark && isPaid) {
    addPaidWatermark(doc, pageWidth, pageHeight);
  }

  // Add company logo
  try {
    const logoDataUrl = await loadImageAsDataUrl(COMPANY_INFO.logo);
    if (logoDataUrl) {
      doc.addImage(logoDataUrl, 'PNG', margin, yPos, 40, 20);
    }
  } catch (error) {
    logger.warn({ data: error }, 'Could not load company logo:');
  }

  // Company Information (top right)
  doc.setFontSize(16);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(59, 130, 246); // Primary blue color
  doc.text(COMPANY_INFO.name, pageWidth - margin, yPos, { align: 'right' });

  yPos += 6;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(107, 114, 128);
  doc.text(COMPANY_INFO.tagline, pageWidth - margin, yPos, { align: 'right' });

  yPos += 5;
  doc.setFontSize(8);
  const companyDetails = [
    COMPANY_INFO.address.full,
    COMPANY_INFO.phone,
    COMPANY_INFO.email,
    COMPANY_INFO.website,
  ];
  companyDetails.forEach((line) => {
    doc.text(line, pageWidth - margin, yPos, { align: 'right' });
    yPos += 4;
  });

  // Reset position for invoice title
  yPos = 50;

  // Invoice Title and Status Badge
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(31, 41, 55);
  doc.text('INVOICE', margin, yPos);

  // Status badge
  const statusBadge = getStatusBadge(invoice.status, isOverdue);
  doc.setFillColor(statusBadge.bgColor[0], statusBadge.bgColor[1], statusBadge.bgColor[2]);
  doc.roundedRect(pageWidth - 45, yPos - 6, 30, 8, 2, 2, 'F');
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(statusBadge.textColor[0], statusBadge.textColor[1], statusBadge.textColor[2]);
  doc.text(statusBadge.text, pageWidth - 30, yPos - 1, { align: 'center' });

  yPos += 8;
  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(75, 85, 99);
  doc.text(`#${invoice.invoice_number}`, margin, yPos);

  yPos += 10;

  // Customer and Invoice Details Section
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.5);
  doc.line(margin, yPos, pageWidth - margin, yPos);
  yPos += 8;

  // Bill To Section
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(55, 65, 81);
  doc.text('BILL TO', margin, yPos);

  yPos += 6;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(31, 41, 55);
  doc.text(`${customer.first_name} ${customer.last_name}`, margin, yPos);

  yPos += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(75, 85, 99);

  if (address) {
    doc.text(address.address_line1, margin, yPos);
    yPos += 4;
    if (address.address_line2) {
      doc.text(address.address_line2, margin, yPos);
      yPos += 4;
    }
    doc.text(`${address.city}, ${address.state} ${address.zip}`, margin, yPos);
    yPos += 4;
  }

  if (customer.email) {
    doc.text(customer.email, margin, yPos);
    yPos += 4;
  }

  if (customer.phone) {
    doc.text(customer.phone, margin, yPos);
  }

  // Invoice Details Section (right side)
  const detailsX = pageWidth / 2 + 10;
  let detailsY = yPos - (address ? 30 : 20);

  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(55, 65, 81);
  doc.text('INVOICE DETAILS', detailsX, detailsY);

  detailsY += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);

  const invoiceDetails = [
    { label: 'Invoice Date:', value: formatDate(invoice.invoice_date) },
    { label: 'Due Date:', value: formatDate(invoice.due_date), highlight: isOverdue },
    { label: 'Terms:', value: invoice.terms },
  ];

  invoiceDetails.forEach((detail) => {
    doc.setTextColor(107, 114, 128);
    doc.text(detail.label, detailsX, detailsY);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(detail.highlight ? 220 : 31, detail.highlight ? 38 : 41, detail.highlight ? 38 : 55);
    doc.text(detail.value, detailsX + 30, detailsY);
    doc.setFont('helvetica', 'normal');
    detailsY += 5;
  });

  yPos += 20;

  // Line Items Table
  yPos = Math.max(yPos, detailsY + 10);

  const tableData = items.map((item) => [
    item.description,
    item.quantity.toString(),
    formatCurrency(item.unit_price),
    formatCurrency(item.total),
  ]);

  doc.autoTable({
    startY: yPos,
    head: [['Description', 'Qty', 'Unit Price', 'Total']],
    body: tableData,
    theme: 'striped',
    headStyles: {
      fillColor: [59, 130, 246],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 10,
    },
    bodyStyles: {
      fontSize: 9,
      textColor: [75, 85, 99],
    },
    alternateRowStyles: {
      fillColor: [249, 250, 251],
    },
    columnStyles: {
      0: { cellWidth: 90 },
      1: { cellWidth: 20, halign: 'right' },
      2: { cellWidth: 35, halign: 'right' },
      3: { cellWidth: 35, halign: 'right' },
    },
    margin: { left: margin, right: margin },
  });

  yPos = doc.lastAutoTable?.finalY || yPos + 60;
  yPos += 10;

  // Totals Section
  const totalsX = pageWidth - margin - 60;
  const totalsData = [
    { label: 'Subtotal:', value: formatCurrency(invoice.subtotal) },
    ...(invoice.tax > 0 ? [{ label: 'Tax:', value: formatCurrency(invoice.tax) }] : []),
    ...(invoice.discount_amount > 0
      ? [{ label: 'Discount:', value: `-${formatCurrency(invoice.discount_amount)}` }]
      : []),
  ];

  doc.setFontSize(10);
  doc.setTextColor(75, 85, 99);

  totalsData.forEach((item) => {
    doc.setFont('helvetica', 'normal');
    doc.text(item.label, totalsX, yPos);
    doc.setFont('helvetica', 'bold');
    doc.text(item.value, pageWidth - margin, yPos, { align: 'right' });
    yPos += 6;
  });

  // Total
  yPos += 2;
  doc.setFillColor(59, 130, 246);
  doc.rect(totalsX - 5, yPos - 5, 65, 10, 'F');
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('Total:', totalsX, yPos);
  doc.text(formatCurrency(invoice.total), pageWidth - margin, yPos, { align: 'right' });

  yPos += 8;

  // Amount Paid
  if (invoice.amount_paid > 0) {
    doc.setFontSize(10);
    doc.setTextColor(75, 85, 99);
    doc.setFont('helvetica', 'normal');
    doc.text('Amount Paid:', totalsX, yPos);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(16, 185, 129);
    doc.text(`-${formatCurrency(invoice.amount_paid)}`, pageWidth - margin, yPos, { align: 'right' });
    yPos += 6;
  }

  // Balance Due Section
  yPos += 5;
  const balanceBoxWidth = 70;
  const balanceBoxHeight = 12;
  const balanceBoxX = pageWidth - margin - balanceBoxWidth;

  const balanceColor = isPaid ? [209, 250, 229] : isOverdue ? [254, 226, 226] : [254, 243, 199];
  const balanceTextColor = isPaid ? [6, 95, 70] : isOverdue ? [153, 27, 27] : [146, 64, 14];
  const balanceBorderColor = isPaid ? [16, 185, 129] : isOverdue ? [220, 38, 38] : [245, 158, 11];

  doc.setFillColor(balanceColor[0], balanceColor[1], balanceColor[2]);
  doc.setDrawColor(balanceBorderColor[0], balanceBorderColor[1], balanceBorderColor[2]);
  doc.setLineWidth(0.8);
  doc.roundedRect(balanceBoxX, yPos - 8, balanceBoxWidth, balanceBoxHeight, 2, 2, 'FD');

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(balanceTextColor[0], balanceTextColor[1], balanceTextColor[2]);
  const balanceLabel = isPaid ? 'PAID IN FULL' : isOverdue ? 'PAST DUE' : 'BALANCE DUE';
  doc.text(balanceLabel, balanceBoxX + 3, yPos - 3);
  doc.setFontSize(13);
  doc.text(formatCurrency(balanceDue), pageWidth - margin - 3, yPos - 3, { align: 'right' });

  yPos += 15;

  // Payment History Section
  if (includePaymentHistory && paymentHistory && paymentHistory.length > 0 && yPos < pageHeight - 60) {
    yPos += 5;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(55, 65, 81);
    doc.text('PAYMENT HISTORY', margin, yPos);
    yPos += 2;

    const paymentTableData = paymentHistory.map((payment) => [
      formatDate(payment.payment_date),
      payment.payment_method,
      payment.reference || '-',
      formatCurrency(payment.amount),
    ]);

    doc.autoTable({
      startY: yPos,
      head: [['Date', 'Method', 'Reference', 'Amount']],
      body: paymentTableData,
      theme: 'plain',
      headStyles: {
        fillColor: [243, 244, 246],
        textColor: [55, 65, 81],
        fontStyle: 'bold',
        fontSize: 9,
      },
      bodyStyles: {
        fontSize: 8,
        textColor: [75, 85, 99],
      },
      columnStyles: {
        0: { cellWidth: 35 },
        1: { cellWidth: 40 },
        2: { cellWidth: 50 },
        3: { cellWidth: 30, halign: 'right' },
      },
      margin: { left: margin, right: margin },
    });

    yPos = doc.lastAutoTable?.finalY || yPos + 30;
    yPos += 10;
  }

  // Notes Section
  if (invoice.notes && yPos < pageHeight - 50) {
    doc.setFillColor(255, 251, 235);
    doc.setDrawColor(252, 211, 77);
    doc.setLineWidth(0.5);
    doc.roundedRect(margin, yPos, pageWidth - 2 * margin, 18, 2, 2, 'FD');

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(146, 64, 14);
    doc.text('Notes:', margin + 3, yPos + 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(120, 53, 15);
    const splitNotes = doc.splitTextToSize(invoice.notes, pageWidth - 2 * margin - 6);
    doc.text(splitNotes, margin + 3, yPos + 10);

    yPos += 25;
  }

  // Payment Instructions (if not paid)
  if (!isPaid && yPos < pageHeight - 50) {
    doc.setFillColor(243, 244, 246);
    doc.roundedRect(margin, yPos, pageWidth - 2 * margin, 25, 2, 2, 'F');

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(55, 65, 81);
    doc.text('Payment Information', margin + 3, yPos + 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(75, 85, 99);
    const splitInstructions = doc.splitTextToSize(
      COMPANY_INFO.paymentInstructions,
      pageWidth - 2 * margin - 40
    );
    doc.text(splitInstructions, margin + 3, yPos + 10);

    doc.setFont('helvetica', 'bold');
    doc.text('Accepted Methods: ', margin + 3, yPos + 19);
    doc.setFont('helvetica', 'normal');
    doc.text(COMPANY_INFO.paymentMethods.join(' • '), margin + 40, yPos + 19);

    // Add QR code for online payment
    if (includeQRCode) {
      try {
        const paymentUrl = `${process.env.NEXT_PUBLIC_APP_URL}/invoices/${invoice.id}/pay`;
        const qrCodeDataUrl = await QRCode.toDataURL(paymentUrl, {
          width: 200,
          margin: 1,
        });
        doc.addImage(qrCodeDataUrl, 'PNG', pageWidth - margin - 23, yPos + 3, 20, 20);
      } catch (error) {
        logger.warn({ data: error }, 'Could not generate QR code:');
      }
    }

    yPos += 30;
  }

  // Footer
  doc.setDrawColor(59, 130, 246);
  doc.setLineWidth(0.8);
  doc.line(margin, pageHeight - 20, pageWidth - margin, pageHeight - 20);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(55, 65, 81);
  doc.text(COMPANY_INFO.thankYouMessage, pageWidth / 2, pageHeight - 15, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.setTextColor(107, 114, 128);
  const footerLine1 = `${COMPANY_INFO.name} • ${COMPANY_INFO.phone} • ${COMPANY_INFO.email}`;
  const footerLine2 = `License: ${COMPANY_INFO.licenseNumber} • Insurance: ${COMPANY_INFO.insuranceNumber}`;
  doc.text(footerLine1, pageWidth / 2, pageHeight - 10, { align: 'center' });
  doc.text(footerLine2, pageWidth / 2, pageHeight - 6, { align: 'center' });

  // Return based on format
  switch (format) {
    case 'download':
      doc.save(`invoice_${invoice.invoice_number}.pdf`);
      return doc;
    case 'datauri':
      return doc.output('datauristring');
    case 'blob':
    default:
      return doc.output('blob');
  }
}

/**
 * Add "PAST DUE" watermark
 */
function addPastDueWatermark(doc: jsPDF, pageWidth: number, pageHeight: number): void {
  doc.saveGraphicsState();
  doc.setTextColor(220, 38, 38);
  doc.setFontSize(80);
  doc.setFont('helvetica', 'bold');

  // Center and rotate watermark
  const text = 'PAST DUE';
  const textWidth = doc.getTextWidth(text);
  const x = pageWidth / 2;
  const y = pageHeight / 2;

  doc.setGState(new doc.GState({ opacity: 0.1 }));
  doc.text(text, x, y, {
    align: 'center',
    angle: 45,
  });
  doc.restoreGraphicsState();
}

/**
 * Add "PAID" watermark
 */
function addPaidWatermark(doc: jsPDF, pageWidth: number, pageHeight: number): void {
  doc.saveGraphicsState();
  doc.setTextColor(16, 185, 129);
  doc.setFontSize(80);
  doc.setFont('helvetica', 'bold');

  const text = 'PAID';
  const x = pageWidth / 2;
  const y = pageHeight / 2;

  doc.setGState(new doc.GState({ opacity: 0.15 }));
  doc.text(text, x, y, {
    align: 'center',
    angle: 45,
  });
  doc.restoreGraphicsState();
}

/**
 * Get status badge configuration
 */
function getStatusBadge(
  status: string,
  isOverdue: boolean
): { text: string; bgColor: [number, number, number]; textColor: [number, number, number] } {
  if (status === 'paid') {
    return { text: 'PAID', bgColor: [16, 185, 129], textColor: [255, 255, 255] };
  }
  if (isOverdue) {
    return { text: 'OVERDUE', bgColor: [220, 38, 38], textColor: [255, 255, 255] };
  }
  if (status === 'partial') {
    return { text: 'PARTIAL', bgColor: [59, 130, 246], textColor: [255, 255, 255] };
  }
  return { text: 'UNPAID', bgColor: [245, 158, 11], textColor: [255, 255, 255] };
}

/**
 * Check if invoice is overdue
 */
function checkIfOverdue(dueDate: string, status: string): boolean {
  if (status === 'paid') return false;
  const due = new Date(dueDate);
  const today = new Date();
  return due < today;
}

/**
 * Format currency
 */
function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

/**
 * Format date
 */
function formatDate(dateString: string): string {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Load image as data URL (for use in PDF)
 */
async function loadImageAsDataUrl(imagePath: string): Promise<string | null> {
  try {
    // Check if running in browser
    if (typeof window !== 'undefined') {
      const response = await fetch(imagePath);
      const blob = await response.blob();
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(blob);
      });
    }
    return null;
  } catch (error) {
    logger.error({ error: error.message || error, stack: error.stack }, 'Error loading image');
    return null;
  }
}

/**
 * Generate PDF and return as base64 string (for API responses)
 */
export async function generateInvoicePDFBase64(
  data: InvoiceData,
  paymentHistory?: PaymentHistoryItem[]
): Promise<string> {
  const blob = (await generateInvoicePDF(data, paymentHistory, {
    format: 'blob',
  })) as Blob;

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = (reader.result as string).split(',')[1];
      resolve(base64);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Generate PDF and trigger download in browser
 */
export async function downloadInvoicePDF(
  data: InvoiceData,
  paymentHistory?: PaymentHistoryItem[]
): Promise<void> {
  await generateInvoicePDF(data, paymentHistory, { format: 'download' });
}
