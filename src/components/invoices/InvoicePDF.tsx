"use client";

import { Document, Page, Text, View, StyleSheet, PDFDownloadLink, Image } from "@react-pdf/renderer";
import type { Invoice } from "@/types/invoice";

// Define PDF styles
const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 11,
    fontFamily: "Helvetica",
    backgroundColor: "#FFFFFF",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 30,
    borderBottom: "2 solid #3b82f6",
    paddingBottom: 15,
  },
  companyInfo: {
    flexDirection: "column",
  },
  companyName: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1e293b",
    marginBottom: 5,
  },
  companyDetails: {
    fontSize: 10,
    color: "#64748b",
    lineHeight: 1.5,
  },
  invoiceInfo: {
    textAlign: "right",
  },
  invoiceTitle: {
    fontSize: 28,
    fontWeight: "bold",
    color: "#3b82f6",
    marginBottom: 5,
  },
  invoiceNumber: {
    fontSize: 12,
    color: "#64748b",
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "bold",
    marginBottom: 10,
    color: "#1e293b",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
  },
  customerInfo: {
    backgroundColor: "#f1f5f9",
    padding: 15,
    borderRadius: 5,
    marginBottom: 20,
  },
  table: {
    marginBottom: 20,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#3b82f6",
    color: "#FFFFFF",
    padding: 10,
    fontWeight: "bold",
    fontSize: 10,
  },
  tableRow: {
    flexDirection: "row",
    borderBottom: "1 solid #e2e8f0",
    padding: 10,
    fontSize: 10,
  },
  tableRowAlt: {
    flexDirection: "row",
    backgroundColor: "#f8fafc",
    borderBottom: "1 solid #e2e8f0",
    padding: 10,
    fontSize: 10,
  },
  col1: { width: "50%" },
  col2: { width: "10%", textAlign: "right" },
  col3: { width: "15%", textAlign: "right" },
  col4: { width: "10%", textAlign: "right" },
  col5: { width: "15%", textAlign: "right" },
  totals: {
    marginLeft: "auto",
    width: "40%",
    marginTop: 20,
  },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 5,
    paddingVertical: 5,
  },
  grandTotal: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTop: "2 solid #3b82f6",
    paddingTop: 10,
    marginTop: 10,
    fontSize: 14,
    fontWeight: "bold",
  },
  footer: {
    position: "absolute",
    bottom: 30,
    left: 40,
    right: 40,
    textAlign: "center",
    fontSize: 9,
    color: "#64748b",
    borderTop: "1 solid #e2e8f0",
    paddingTop: 10,
  },
  notes: {
    marginTop: 20,
    padding: 15,
    backgroundColor: "#fef3c7",
    borderLeft: "3 solid #f59e0b",
  },
  notesTitle: {
    fontWeight: "bold",
    marginBottom: 5,
    fontSize: 12,
  },
  statusBadge: {
    padding: "5 10",
    borderRadius: 5,
    fontSize: 10,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 10,
  },
  paidBadge: {
    backgroundColor: "#dcfce7",
    color: "#166534",
  },
  unpaidBadge: {
    backgroundColor: "#dbeafe",
    color: "#1e40af",
  },
  overdueBadge: {
    backgroundColor: "#fee2e2",
    color: "#991b1b",
  },
  partialBadge: {
    backgroundColor: "#fef3c7",
    color: "#92400e",
  },
});

// PDF Document Component
function InvoicePDFDocument({ invoice }: { invoice: Invoice }) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case "paid":
        return styles.paidBadge;
      case "overdue":
        return styles.overdueBadge;
      case "partial":
        return styles.partialBadge;
      default:
        return styles.unpaidBadge;
    }
  };

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.companyInfo}>
            <Text style={styles.companyName}>2 Seasons Heating & Cooling</Text>
            <Text style={styles.companyDetails}>
              123 Main Street{"\n"}
              Anytown, ST 12345{"\n"}
              Phone: (555) 123-4567{"\n"}
              Email: info@2seasonsheating.com
            </Text>
          </View>
          <View style={styles.invoiceInfo}>
            <Text style={styles.invoiceTitle}>INVOICE</Text>
            <Text style={styles.invoiceNumber}>#{invoice.invoice_number}</Text>
            <Text style={[styles.invoiceNumber, { marginTop: 5 }]}>
              Date: {formatDate(invoice.invoice_date)}
            </Text>
            <Text style={styles.invoiceNumber}>
              Due: {formatDate(invoice.due_date)}
            </Text>
          </View>
        </View>

        {/* Status Badge */}
        <View style={[styles.statusBadge, getStatusStyle(invoice.status)]}>
          <Text>{invoice.status.toUpperCase()}</Text>
        </View>

        {/* Customer Information */}
        <View style={styles.customerInfo}>
          <Text style={[styles.sectionTitle, { marginBottom: 8 }]}>Bill To:</Text>
          {invoice.customer && (
            <>
              <Text style={{ fontWeight: "bold", marginBottom: 3 }}>
                {invoice.customer.first_name} {invoice.customer.last_name}
              </Text>
              {invoice.customer.email && (
                <Text style={{ fontSize: 10, color: "#64748b" }}>{invoice.customer.email}</Text>
              )}
              {invoice.customer.phone && (
                <Text style={{ fontSize: 10, color: "#64748b" }}>{invoice.customer.phone}</Text>
              )}
            </>
          )}
        </View>

        {/* Line Items Table */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.col1}>Description</Text>
            <Text style={styles.col2}>Qty</Text>
            <Text style={styles.col3}>Price</Text>
            <Text style={styles.col4}>Tax</Text>
            <Text style={styles.col5}>Total</Text>
          </View>
          {invoice.items?.map((item, index) => (
            <View key={item.id} style={index % 2 === 0 ? styles.tableRow : styles.tableRowAlt}>
              <View style={styles.col1}>
                <Text style={{ fontWeight: "bold" }}>{item.description}</Text>
                <Text style={{ fontSize: 8, color: "#64748b", marginTop: 2 }}>
                  {item.item_type}
                </Text>
              </View>
              <Text style={styles.col2}>{item.quantity}</Text>
              <Text style={styles.col3}>{formatCurrency(item.unit_price)}</Text>
              <Text style={styles.col4}>
                {item.tax_rate > 0 ? `${item.tax_rate}%` : "-"}
              </Text>
              <Text style={styles.col5}>{formatCurrency(item.total)}</Text>
            </View>
          ))}
        </View>

        {/* Totals */}
        <View style={styles.totals}>
          <View style={styles.totalRow}>
            <Text>Subtotal:</Text>
            <Text>{formatCurrency(invoice.subtotal)}</Text>
          </View>
          {invoice.tax > 0 && (
            <View style={styles.totalRow}>
              <Text>Tax:</Text>
              <Text>{formatCurrency(invoice.tax)}</Text>
            </View>
          )}
          {invoice.discount_amount > 0 && (
            <View style={[styles.totalRow, { color: "#16a34a" }]}>
              <Text>Discount:</Text>
              <Text>-{formatCurrency(invoice.discount_amount)}</Text>
            </View>
          )}
          <View style={styles.grandTotal}>
            <Text>Total Due:</Text>
            <Text>{formatCurrency(invoice.total)}</Text>
          </View>
          {invoice.amount_paid > 0 && (
            <View style={[styles.totalRow, { color: "#16a34a", marginTop: 5 }]}>
              <Text>Amount Paid:</Text>
              <Text>{formatCurrency(invoice.amount_paid)}</Text>
            </View>
          )}
          {invoice.total - invoice.amount_paid > 0 && (
            <View style={[styles.totalRow, { color: "#dc2626", fontWeight: "bold" }]}>
              <Text>Balance Due:</Text>
              <Text>{formatCurrency(invoice.total - invoice.amount_paid)}</Text>
            </View>
          )}
        </View>

        {/* Notes */}
        {invoice.notes && (
          <View style={styles.notes}>
            <Text style={styles.notesTitle}>Notes:</Text>
            <Text style={{ fontSize: 10 }}>{invoice.notes}</Text>
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          <Text>Thank you for your business!</Text>
          <Text style={{ marginTop: 5 }}>
            Questions? Contact us at info@2seasonsheating.com or (555) 123-4567
          </Text>
          <Text style={{ marginTop: 5, fontSize: 8 }}>
            Payment Terms: {invoice.terms}
          </Text>
        </View>
      </Page>
    </Document>
  );
}

// Export Component
export function InvoicePDFButton({ invoice }: { invoice: Invoice }) {
  return (
    <PDFDownloadLink
      document={<InvoicePDFDocument invoice={invoice} />}
      fileName={`invoice_${invoice.invoice_number}.pdf`}
      className="w-full btn btn-primary"
    >
      {({ loading }) => (loading ? "Generating PDF..." : "📄 Download PDF")}
    </PDFDownloadLink>
  );
}

export default InvoicePDFDocument;
