# Invoice PDF Generation - Quick Reference

## Quick Start

### 1. Generate PDF in Browser
```typescript
import { generateInvoicePDF } from '@/lib/pdf-generator';
import { getInvoiceData } from '@/lib/invoices/get-invoice-data';

const invoiceData = await getInvoiceData(invoiceId);
const pdfBlob = await generateInvoicePDF(invoiceData);
```

### 2. Download PDF
```typescript
import { downloadInvoicePDF } from '@/lib/pdf-generator';

await downloadInvoicePDF(invoiceData, paymentHistory);
```

### 3. Use API Endpoint
```typescript
// Preview
fetch('/api/invoices/{id}/pdf')

// Download
fetch('/api/invoices/{id}/pdf?download=true')

// Email
fetch('/api/invoices/{id}/email', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' }
})
```

### 4. Use UI Components
```tsx
import InvoicePDFPreview from '@/components/invoices/InvoicePDFPreview';

<InvoicePDFPreview
  invoiceId={invoice.id}
  invoiceNumber={invoice.invoice_number}
  isOpen={showModal}
  onClose={() => setShowModal(false)}
/>
```

## API Endpoints

### GET /api/invoices/[id]/pdf
Generate and return PDF

**Query Params:**
- `download`: boolean (force download)
- `includePaymentHistory`: boolean
- `includeQRCode`: boolean

**Response:** PDF file

### POST /api/invoices/[id]/email
Send invoice email with PDF

**Body:**
```json
{
  "includePaymentHistory": true,
  "recipientEmail": "optional@example.com"
}
```

## Components

### InvoicePDFPreview
Full-featured modal with preview, download, email, print

```tsx
<InvoicePDFPreview
  invoiceId="abc-123"
  invoiceNumber="INV-001"
  isOpen={show}
  onClose={handleClose}
/>
```

### InvoicePDFActions
Quick action buttons

```tsx
<InvoicePDFActions
  invoiceId="abc-123"
  invoiceNumber="INV-001"
  onPreview={() => setShow(true)}
/>
```

## Features

- ✅ Company branding with logo
- ✅ Professional line items table
- ✅ Automatic calculations
- ✅ Payment history
- ✅ QR code for payments
- ✅ PAID/PAST DUE watermarks
- ✅ Multi-page support
- ✅ Email with PDF attachment
- ✅ Activity logging

## Testing

Run in browser console:
```javascript
window.testInvoicePDF()
```

## Common Customizations

### Change Colors
Edit `/src/lib/pdf-generator.ts`:
```typescript
const primaryColor = [59, 130, 246]; // RGB
```

### Modify Layout
```typescript
const margin = 15; // mm
doc.setFontSize(12); // points
```

### Update Company Info
Edit `/src/lib/company-info.ts`

## Files

- Library: `/src/lib/pdf-generator.ts`
- API: `/src/app/api/invoices/[id]/pdf/route.ts`
- Components: `/src/components/invoices/InvoicePDFPreview.tsx`
- Tests: `/src/lib/pdf/test-invoice-pdf.ts`
- Guide: `/src/lib/pdf/INVOICE_PDF_GUIDE.md`

## Dependencies

```json
{
  "jspdf": "^3.0.3",
  "jspdf-autotable": "^5.0.2",
  "qrcode": "^1.5.4"
}
```

## Support

See `/src/lib/pdf/INVOICE_PDF_GUIDE.md` for detailed documentation.
