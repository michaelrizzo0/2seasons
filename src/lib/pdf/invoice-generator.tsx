/**
 * Invoice PDF Generator using React-PDF
 * Generates professional, branded PDFs for customer invoices
 */

import React from 'react';
import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
  Font,
} from '@react-pdf/renderer';
import { COMPANY_INFO } from '@/lib/company-info';

// Register fonts (optional - using default fonts)
// Font.register({
//   family: 'Roboto',
//   src: 'https://fonts.gstatic.com/s/roboto/v30/KFOmCnqEu92Fr1Me5WZLCzYlKw.ttf'
// });

// Define interfaces for invoice data
export interface InvoiceData {
  invoice: {
    id: string;
    invoice_number: string;
    invoice_date: string;
    issue_date: string;
    due_date: string;
    subtotal: number;
    tax: number;
    discount_amount: number;
    total: number;
    amount_paid: number;
    status: 'unpaid' | 'partial' | 'paid' | 'overdue' | 'void';
    terms: string;
    notes?: string;
  };
  customer: {
    first_name: string;
    last_name: string;
    email?: string;
    phone?: string;
  };
  address?: {
    address_line1: string;
    address_line2?: string;
    city: string;
    state: string;
    zip: string;
  };
  items: Array<{
    id: string;
    description: string;
    quantity: number;
    unit_price: number;
    tax_amount: number;
    total: number;
  }>;
}

// Styles for the PDF
const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: 'Helvetica',
    backgroundColor: '#FFFFFF',
  },

  // Header Section
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
    borderBottom: `3px solid ${COMPANY_INFO.primaryColor}`,
    paddingBottom: 20,
  },
  logo: {
    width: 120,
    height: 60,
    objectFit: 'contain',
  },
  logoPlaceholder: {
    width: 120,
    height: 60,
    backgroundColor: '#E5E7EB',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 4,
  },
  companyInfo: {
    textAlign: 'right',
  },
  companyName: {
    fontSize: 20,
    fontFamily: 'Helvetica-Bold',
    color: COMPANY_INFO.primaryColor,
    marginBottom: 4,
  },
  companyTagline: {
    fontSize: 9,
    color: COMPANY_INFO.secondaryColor,
    marginBottom: 8,
  },
  companyDetails: {
    fontSize: 9,
    color: '#6B7280',
    lineHeight: 1.4,
  },

  // Invoice Title Section
  invoiceTitle: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 25,
  },
  invoiceTitleText: {
    fontSize: 28,
    fontFamily: 'Helvetica-Bold',
    color: '#1F2937',
  },
  invoiceNumber: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    color: '#4B5563',
    marginTop: 8,
  },

  // Customer & Invoice Details Section
  detailsSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  detailsBox: {
    width: '48%',
  },
  detailsTitle: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    color: '#374151',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  detailsText: {
    fontSize: 10,
    color: '#4B5563',
    lineHeight: 1.5,
  },
  detailsTextBold: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: '#1F2937',
    marginBottom: 2,
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  dateLabel: {
    fontSize: 9,
    color: '#6B7280',
  },
  dateValue: {
    fontSize: 9,
    fontFamily: 'Helvetica-Bold',
    color: '#1F2937',
  },
  dueDateOverdue: {
    color: '#DC2626',
    fontFamily: 'Helvetica-Bold',
  },

  // Line Items Table
  table: {
    marginBottom: 30,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: COMPANY_INFO.primaryColor,
    color: '#FFFFFF',
    padding: 10,
    fontFamily: 'Helvetica-Bold',
    fontSize: 10,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottom: '1px solid #E5E7EB',
    padding: 10,
    minHeight: 35,
  },
  tableRowAlt: {
    backgroundColor: '#F9FAFB',
  },

  // Table Columns
  colDescription: {
    width: '45%',
    paddingRight: 10,
  },
  colQuantity: {
    width: '15%',
    textAlign: 'right',
  },
  colUnitPrice: {
    width: '20%',
    textAlign: 'right',
  },
  colTotal: {
    width: '20%',
    textAlign: 'right',
  },

  // Totals Section
  totalsSection: {
    marginLeft: 'auto',
    width: '45%',
    marginBottom: 30,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 10,
  },
  totalLabel: {
    fontSize: 10,
    color: '#4B5563',
  },
  totalValue: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: '#1F2937',
  },
  totalRowFinal: {
    backgroundColor: COMPANY_INFO.primaryColor,
    color: '#FFFFFF',
    padding: 12,
    marginTop: 5,
  },
  totalLabelFinal: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    color: '#FFFFFF',
  },
  totalValueFinal: {
    fontSize: 14,
    fontFamily: 'Helvetica-Bold',
    color: '#FFFFFF',
  },

  // Balance Due Section
  balanceSection: {
    backgroundColor: '#FEF3C7',
    border: '2px solid #F59E0B',
    borderRadius: 6,
    padding: 15,
    marginBottom: 25,
  },
  balanceSectionOverdue: {
    backgroundColor: '#FEE2E2',
    border: '2px solid #DC2626',
  },
  balanceSectionPaid: {
    backgroundColor: '#D1FAE5',
    border: '2px solid #10B981',
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceLabel: {
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    color: '#92400E',
  },
  balanceLabelOverdue: {
    color: '#991B1B',
  },
  balanceLabelPaid: {
    color: '#065F46',
  },
  balanceValue: {
    fontSize: 16,
    fontFamily: 'Helvetica-Bold',
    color: '#92400E',
  },
  balanceValueOverdue: {
    color: '#DC2626',
  },
  balanceValuePaid: {
    color: '#10B981',
  },

  // Payment Info Section
  paymentSection: {
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
    padding: 15,
    marginBottom: 25,
  },
  paymentTitle: {
    fontSize: 11,
    fontFamily: 'Helvetica-Bold',
    color: '#374151',
    marginBottom: 8,
  },
  paymentText: {
    fontSize: 9,
    color: '#4B5563',
    lineHeight: 1.6,
    marginBottom: 6,
  },
  paymentMethods: {
    fontSize: 9,
    color: '#4B5563',
    marginTop: 4,
  },

  // Notes Section
  notesSection: {
    marginBottom: 20,
    padding: 12,
    backgroundColor: '#FFFBEB',
    borderRadius: 4,
    border: '1px solid #FCD34D',
  },
  notesTitle: {
    fontSize: 10,
    fontFamily: 'Helvetica-Bold',
    color: '#92400E',
    marginBottom: 6,
  },
  notesText: {
    fontSize: 9,
    color: '#78350F',
    lineHeight: 1.5,
  },

  // Footer
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 40,
    right: 40,
    borderTop: `2px solid ${COMPANY_INFO.primaryColor}`,
    paddingTop: 15,
  },
  footerText: {
    fontSize: 9,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 1.5,
  },
  footerTextBold: {
    fontFamily: 'Helvetica-Bold',
    color: '#374151',
  },

  // Watermark for unpaid invoices
  watermark: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: 'translate(-50%, -50%) rotate(-45deg)',
    fontSize: 80,
    fontFamily: 'Helvetica-Bold',
    color: 'rgba(220, 38, 38, 0.1)',
    zIndex: -1,
  },

  // Status Badge
  statusBadge: {
    position: 'absolute',
    top: 50,
    right: 40,
    padding: '8px 16px',
    borderRadius: 20,
    fontSize: 12,
    fontFamily: 'Helvetica-Bold',
    textTransform: 'uppercase',
  },
  statusPaid: {
    backgroundColor: '#10B981',
    color: '#FFFFFF',
  },
  statusOverdue: {
    backgroundColor: '#DC2626',
    color: '#FFFFFF',
  },
  statusUnpaid: {
    backgroundColor: '#F59E0B',
    color: '#FFFFFF',
  },
  statusPartial: {
    backgroundColor: '#3B82F6',
    color: '#FFFFFF',
  },
});

// Helper function to format currency
const formatCurrency = (amount: number): string => {
  return `$${amount.toFixed(2)}`;
};

// Helper function to format date
const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

// Helper function to check if invoice is overdue
const isOverdue = (dueDate: string, status: string): boolean => {
  if (status === 'paid') return false;
  const due = new Date(dueDate);
  const today = new Date();
  return due < today;
};

// Main Invoice PDF Document Component
export const InvoicePDF: React.FC<{ data: InvoiceData }> = ({ data }) => {
  const { invoice, customer, address, items } = data;
  const balanceDue = invoice.total - invoice.amount_paid;
  const overdue = isOverdue(invoice.due_date, invoice.status);
  const isPaid = invoice.status === 'paid';

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Watermark for unpaid invoices */}
        {!isPaid && overdue && (
          <Text style={styles.watermark}>UNPAID</Text>
        )}

        {/* Header with Logo and Company Info */}
        <View style={styles.header}>
          <View>
            {/* Company Logo */}
            <Image
              src={`${process.env.NEXT_PUBLIC_APP_URL}${COMPANY_INFO.logo}`}
              style={styles.logo}
            />
          </View>

          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>{COMPANY_INFO.name}</Text>
            <Text style={styles.companyTagline}>{COMPANY_INFO.tagline}</Text>
            <Text style={styles.companyDetails}>
              {COMPANY_INFO.address.full}{'\n'}
              {COMPANY_INFO.phone}{'\n'}
              {COMPANY_INFO.email}{'\n'}
              {COMPANY_INFO.website}
            </Text>
          </View>
        </View>

        {/* Invoice Title and Number */}
        <View style={styles.invoiceTitle}>
          <View>
            <Text style={styles.invoiceTitleText}>INVOICE</Text>
            <Text style={styles.invoiceNumber}>#{invoice.invoice_number}</Text>
          </View>

          {/* Status Badge */}
          <View
            style={[
              styles.statusBadge,
              isPaid && styles.statusPaid,
              overdue && styles.statusOverdue,
              !isPaid && !overdue && invoice.status === 'partial' && styles.statusPartial,
              !isPaid && !overdue && invoice.status === 'unpaid' && styles.statusUnpaid,
            ]}
          >
            <Text>
              {isPaid ? 'PAID' : overdue ? 'OVERDUE' : invoice.status.toUpperCase()}
            </Text>
          </View>
        </View>

        {/* Customer and Invoice Details */}
        <View style={styles.detailsSection}>
          {/* Bill To */}
          <View style={styles.detailsBox}>
            <Text style={styles.detailsTitle}>Bill To</Text>
            <Text style={styles.detailsTextBold}>
              {customer.first_name} {customer.last_name}
            </Text>
            {address && (
              <>
                <Text style={styles.detailsText}>{address.address_line1}</Text>
                {address.address_line2 && (
                  <Text style={styles.detailsText}>{address.address_line2}</Text>
                )}
                <Text style={styles.detailsText}>
                  {address.city}, {address.state} {address.zip}
                </Text>
              </>
            )}
            {customer.email && (
              <Text style={styles.detailsText}>{customer.email}</Text>
            )}
            {customer.phone && (
              <Text style={styles.detailsText}>{customer.phone}</Text>
            )}
          </View>

          {/* Invoice Details */}
          <View style={styles.detailsBox}>
            <Text style={styles.detailsTitle}>Invoice Details</Text>
            <View style={styles.dateRow}>
              <Text style={styles.dateLabel}>Invoice Date:</Text>
              <Text style={styles.dateValue}>{formatDate(invoice.invoice_date)}</Text>
            </View>
            <View style={styles.dateRow}>
              <Text style={[styles.dateLabel, overdue && styles.dueDateOverdue]}>
                Due Date:
              </Text>
              <Text style={[styles.dateValue, overdue && styles.dueDateOverdue]}>
                {formatDate(invoice.due_date)}
              </Text>
            </View>
            <View style={styles.dateRow}>
              <Text style={styles.dateLabel}>Terms:</Text>
              <Text style={styles.dateValue}>{invoice.terms}</Text>
            </View>
          </View>
        </View>

        {/* Line Items Table */}
        <View style={styles.table}>
          {/* Table Header */}
          <View style={styles.tableHeader}>
            <Text style={styles.colDescription}>Description</Text>
            <Text style={styles.colQuantity}>Qty</Text>
            <Text style={styles.colUnitPrice}>Unit Price</Text>
            <Text style={styles.colTotal}>Total</Text>
          </View>

          {/* Table Rows */}
          {items.map((item, index) => (
            <View
              key={item.id}
              style={[
                styles.tableRow,
                index % 2 === 1 && styles.tableRowAlt,
              ]}
            >
              <Text style={styles.colDescription}>{item.description}</Text>
              <Text style={styles.colQuantity}>{item.quantity}</Text>
              <Text style={styles.colUnitPrice}>{formatCurrency(item.unit_price)}</Text>
              <Text style={styles.colTotal}>{formatCurrency(item.total)}</Text>
            </View>
          ))}
        </View>

        {/* Totals Section */}
        <View style={styles.totalsSection}>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Subtotal:</Text>
            <Text style={styles.totalValue}>{formatCurrency(invoice.subtotal)}</Text>
          </View>

          {invoice.tax > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Tax:</Text>
              <Text style={styles.totalValue}>{formatCurrency(invoice.tax)}</Text>
            </View>
          )}

          {invoice.discount_amount > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Discount:</Text>
              <Text style={styles.totalValue}>-{formatCurrency(invoice.discount_amount)}</Text>
            </View>
          )}

          <View style={[styles.totalRow, styles.totalRowFinal]}>
            <Text style={styles.totalLabelFinal}>Total:</Text>
            <Text style={styles.totalValueFinal}>{formatCurrency(invoice.total)}</Text>
          </View>

          {invoice.amount_paid > 0 && (
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Amount Paid:</Text>
              <Text style={styles.totalValue}>-{formatCurrency(invoice.amount_paid)}</Text>
            </View>
          )}
        </View>

        {/* Balance Due Section */}
        <View
          style={[
            styles.balanceSection,
            overdue && styles.balanceSectionOverdue,
            isPaid && styles.balanceSectionPaid,
          ]}
        >
          <View style={styles.balanceRow}>
            <Text
              style={[
                styles.balanceLabel,
                overdue && styles.balanceLabelOverdue,
                isPaid && styles.balanceLabelPaid,
              ]}
            >
              {isPaid ? 'PAID IN FULL' : overdue ? 'PAST DUE' : 'BALANCE DUE'}
            </Text>
            <Text
              style={[
                styles.balanceValue,
                overdue && styles.balanceValueOverdue,
                isPaid && styles.balanceValuePaid,
              ]}
            >
              {formatCurrency(balanceDue)}
            </Text>
          </View>
        </View>

        {/* Notes Section */}
        {invoice.notes && (
          <View style={styles.notesSection}>
            <Text style={styles.notesTitle}>Notes</Text>
            <Text style={styles.notesText}>{invoice.notes}</Text>
          </View>
        )}

        {/* Payment Information */}
        {!isPaid && (
          <View style={styles.paymentSection}>
            <Text style={styles.paymentTitle}>Payment Information</Text>
            <Text style={styles.paymentText}>
              {COMPANY_INFO.paymentInstructions}
            </Text>
            <Text style={styles.paymentMethods}>
              <Text style={styles.paymentTitle}>Accepted Payment Methods: </Text>
              {COMPANY_INFO.paymentMethods.join(' • ')}
            </Text>
            {overdue && (
              <Text style={[styles.paymentText, { marginTop: 8, color: '#DC2626' }]}>
                ⚠ {COMPANY_INFO.latePaymentPolicy}
              </Text>
            )}
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>
            <Text style={styles.footerTextBold}>{COMPANY_INFO.thankYouMessage}</Text>
            {'\n'}
            {COMPANY_INFO.name} • {COMPANY_INFO.phone} • {COMPANY_INFO.email}
            {'\n'}
            License: {COMPANY_INFO.licenseNumber} • Insurance: {COMPANY_INFO.insuranceNumber}
          </Text>
        </View>
      </Page>
    </Document>
  );
};

export default InvoicePDF;
