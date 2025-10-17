# Invoice PDF Generation Feature

Complete implementation guide for the Invoice PDF Generation system using jsPDF and jsPDF-AutoTable.

## Overview

The Invoice PDF Generation feature provides professional, branded PDF invoices with:
- Company logo and branding
- Detailed line items table
- Automatic calculations (subtotal, tax, discounts, totals)
- Payment history section
- Terms and conditions
- QR code for online payments
- Watermarks for PAID/PAST DUE status
- Multi-page support
- Email delivery capabilities

## Architecture

### Core Components

1. **PDF Generator Library** (`/src/lib/pdf-generator.ts`)
   - Uses jsPDF and jsPDF-AutoTable
   - Generates professional PDF invoices
   - Includes watermarks, QR codes, and branding
   - Supports multiple output formats (blob, download, datauri)

2. **API Endpoint** (`/src/app/api/invoices/[id]/pdf/route.ts`)
   - GET endpoint for PDF generation
   - Authentication and authorization
   - Optional query parameters for customization
   - Streaming PDF response

3. **UI Components**
   - `InvoicePDFPreview.tsx` - Modal for previewing, downloading, emailing, and printing
   - `InvoicePDFActions.tsx` - Quick action buttons for PDF operations
   - `InvoiceDetailsWithPDF.tsx` - Example integration component

4. **Email API** (`/src/app/api/invoices/[id]/email/route.ts`)
   - POST endpoint for sending invoice emails
   - Attaches PDF to email
   - Logs activity

## Installation

### Required Packages

```bash
npm install jspdf jspdf-autotable qrcode
npm install --save-dev @types/jspdf @types/qrcode
```

### Package Versions
- `jspdf`: ^3.0.3
- `jspdf-autotable`: ^5.0.2
- `qrcode`: ^1.5.4

## Usage

### 1. Basic PDF Generation

```typescript
import { generateInvoicePDF } from '@/lib/pdf-generator';
import { getInvoiceData } from '@/lib/invoices/get-invoice-data';

// Fetch invoice data
const invoiceData = await getInvoiceData(invoiceId);

// Generate PDF as blob
const pdfBlob = await generateInvoicePDF(invoiceData, paymentHistory, {
  format: 'blob',
  includePaymentHistory: true,
  includeQRCode: true,
  addWatermark: true,
});
```

### 2. Download PDF in Browser

```typescript
import { downloadInvoicePDF } from '@/lib/pdf-generator';

// Triggers browser download
await downloadInvoicePDF(invoiceData, paymentHistory);
```

### 3. Using the API Endpoint

#### Preview PDF
```
GET /api/invoices/{invoiceId}/pdf
```

#### Download PDF
```
GET /api/invoices/{invoiceId}/pdf?download=true
```

#### Customize Options
```
GET /api/invoices/{invoiceId}/pdf?download=true&includePaymentHistory=false&includeQRCode=false
```

### 4. Using UI Components

```tsx
import InvoicePDFPreview from '@/components/invoices/InvoicePDFPreview';
import { InvoicePDFActions } from '@/components/invoices/InvoicePDFPreview';

function InvoicePage({ invoice }) {
  const [showPreview, setShowPreview] = useState(false);

  return (
    <div>
      {/* Quick Actions */}
      <InvoicePDFActions
        invoiceId={invoice.id}
        invoiceNumber={invoice.invoice_number}
        onPreview={() => setShowPreview(true)}
      />

      {/* PDF Preview Modal */}
      <InvoicePDFPreview
        invoiceId={invoice.id}
        invoiceNumber={invoice.invoice_number}
        isOpen={showPreview}
        onClose={() => setShowPreview(false)}
      />
    </div>
  );
}
```

### 5. Email Invoice with PDF

```typescript
// POST /api/invoices/{invoiceId}/email
const response = await fetch(`/api/invoices/${invoiceId}/email`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    includePaymentHistory: true,
    recipientEmail: 'customer@example.com', // Optional, uses customer's email by default
  }),
});
```

## Features in Detail

### 1. Company Branding

The PDF automatically includes:
- Company logo (from `/public/images/2seasons-logo.png`)
- Company name, tagline, and contact information
- Brand colors (defined in `COMPANY_INFO`)
- Professional layout and styling

### 2. Line Items Table

Uses jsPDF-AutoTable to create:
- Responsive table with columns: Description, Qty, Unit Price, Total
- Alternating row colors for readability
- Automatic page breaks for long lists
- Professional styling matching brand colors

### 3. Calculations

Automatically displays:
- Subtotal
- Tax (if applicable)
- Discounts (if applicable)
- Total amount
- Amount paid
- Balance due

### 4. Status Indicators

Visual indicators include:
- Status badge (PAID, UNPAID, OVERDUE, PARTIAL)
- Color-coded balance due section
- Highlighted due dates for overdue invoices

### 5. Watermarks

Automatic watermarks:
- **PAID**: Green, semi-transparent, rotated 45°
- **PAST DUE**: Red, semi-transparent, rotated 45°
- Only shown when appropriate

### 6. QR Code

Generates QR code for:
- Direct link to online payment page
- Displayed in payment instructions section
- Automatically generated using `qrcode` library

### 7. Payment History

Optional table showing:
- Payment date
- Payment method
- Reference number
- Amount

### 8. Multi-page Support

Automatic handling of:
- Long line item lists
- Page breaks
- Footer on every page
- Consistent header styling

## API Reference

### GET /api/invoices/[id]/pdf

Generate and return invoice PDF.

#### Query Parameters
- `download` (boolean): Force download vs inline display. Default: `false`
- `includePaymentHistory` (boolean): Include payment history table. Default: `true`
- `includeQRCode` (boolean): Include QR code for payments. Default: `true`

#### Response
- **Content-Type**: `application/pdf`
- **Content-Disposition**: `attachment` (if download=true) or `inline`

#### Authentication
Required. Either customer (own invoices only) or employee (with financial dashboard access).

#### Example
```typescript
// Preview in browser
fetch('/api/invoices/abc-123/pdf')

// Download
fetch('/api/invoices/abc-123/pdf?download=true')

// Without payment history
fetch('/api/invoices/abc-123/pdf?includePaymentHistory=false')
```

### POST /api/invoices/[id]/email

Send invoice via email with PDF attachment.

#### Request Body
```json
{
  "includePaymentHistory": true,
  "recipientEmail": "customer@example.com" // Optional
}
```

#### Response
```json
{
  "success": true,
  "message": "Invoice email sent successfully",
  "recipient": "customer@example.com"
}
```

## Customization

### Modify PDF Layout

Edit `/src/lib/pdf-generator.ts`:

```typescript
// Change colors
const primaryColor = [59, 130, 246]; // RGB

// Adjust margins
const margin = 15; // mm

// Modify font sizes
doc.setFontSize(12); // points
```

### Add Custom Sections

```typescript
// Add after notes section
yPos += 10;
doc.setFontSize(10);
doc.setFont('helvetica', 'bold');
doc.text('Custom Section', margin, yPos);
yPos += 5;
doc.setFont('helvetica', 'normal');
doc.text('Custom content here', margin, yPos);
```

### Customize Email Template

Edit `/src/app/api/invoices/[id]/email/route.ts`:

```typescript
const emailBody = `
  <h2>Your Custom Subject</h2>
  <p>Custom message content...</p>
`;
```

## Best Practices

1. **Always include error handling**
   ```typescript
   try {
     const pdf = await generateInvoicePDF(data);
   } catch (error) {
     console.error('PDF generation failed:', error);
     // Show user-friendly error message
   }
   ```

2. **Validate data before generating**
   ```typescript
   if (!invoiceData || !invoiceData.invoice) {
     throw new Error('Invalid invoice data');
   }
   ```

3. **Clean up blob URLs**
   ```typescript
   useEffect(() => {
     return () => {
       if (pdfUrl) {
         URL.revokeObjectURL(pdfUrl);
       }
     };
   }, [pdfUrl]);
   ```

4. **Log PDF activities**
   ```typescript
   await supabase.from('invoice_activity').insert({
     invoice_id: id,
     action: 'viewed',
     notes: 'Downloaded PDF',
   });
   ```

5. **Handle large invoices**
   - jsPDF-AutoTable automatically handles page breaks
   - Test with 50+ line items to ensure proper pagination

## Troubleshooting

### Logo Not Displaying

**Issue**: Company logo doesn't show in PDF

**Solution**:
1. Ensure logo exists at `/public/images/2seasons-logo.png`
2. Check if `NEXT_PUBLIC_APP_URL` is set in environment variables
3. Logo must be accessible via HTTP (local or deployed)

### QR Code Not Generating

**Issue**: QR code missing from PDF

**Solution**:
1. Verify `qrcode` package is installed
2. Check `NEXT_PUBLIC_APP_URL` environment variable
3. Ensure payment URL is valid

### PDF Cut Off or Overlapping

**Issue**: Content extends beyond page boundaries

**Solution**:
1. Check `yPos` tracking throughout generation
2. Ensure margins are consistent
3. Add page breaks for long content:
   ```typescript
   if (yPos > pageHeight - 30) {
     doc.addPage();
     yPos = margin;
   }
   ```

### Memory Issues with Large PDFs

**Issue**: Browser crashes or slow performance

**Solution**:
1. Generate PDFs on server-side when possible
2. Use streaming for very large documents
3. Consider pagination for 100+ items

## Performance Optimization

1. **Cache company logo**
   ```typescript
   let logoCache: string | null = null;

   async function loadLogo() {
     if (!logoCache) {
       logoCache = await loadImageAsDataUrl(COMPANY_INFO.logo);
     }
     return logoCache;
   }
   ```

2. **Generate PDFs server-side**
   - Better for large invoices
   - Reduces client memory usage
   - Faster generation

3. **Use blob storage for frequent access**
   - Store generated PDFs in cloud storage
   - Serve pre-generated PDFs when possible
   - Regenerate only when invoice changes

## Testing

### Unit Tests
```typescript
describe('Invoice PDF Generation', () => {
  it('should generate PDF with all sections', async () => {
    const invoiceData = getMockInvoiceData();
    const pdf = await generateInvoicePDF(invoiceData);
    expect(pdf).toBeDefined();
  });

  it('should include watermark for overdue invoices', async () => {
    const overdueInvoice = getMockOverdueInvoice();
    const pdf = await generateInvoicePDF(overdueInvoice);
    // Test for watermark presence
  });
});
```

### Integration Tests
```typescript
describe('PDF API Endpoint', () => {
  it('should return PDF for authenticated user', async () => {
    const response = await fetch('/api/invoices/test-id/pdf', {
      headers: { Authorization: 'Bearer test-token' },
    });
    expect(response.headers.get('content-type')).toBe('application/pdf');
  });
});
```

## Security Considerations

1. **Authentication**: Always verify user identity
2. **Authorization**: Check user permissions for each invoice
3. **Data Validation**: Validate all input data
4. **Rate Limiting**: Implement rate limits on PDF generation
5. **Audit Logging**: Log all PDF generation and email activities

## Future Enhancements

Potential improvements:
- [ ] Support for multiple currencies
- [ ] Customizable templates per invoice type
- [ ] Batch PDF generation for multiple invoices
- [ ] Digital signatures
- [ ] Multi-language support
- [ ] Custom branding per customer
- [ ] Invoice templates library
- [ ] PDF/A compliance for archival
- [ ] Integration with e-signature services

## Support

For issues or questions:
- Check the troubleshooting section above
- Review the example components
- Consult jsPDF documentation: https://github.com/parallax/jsPDF
- Consult jsPDF-AutoTable documentation: https://github.com/simonbengtsson/jsPDF-AutoTable

## License

This implementation is part of the 2 Seasons Heating & Cooling application.
