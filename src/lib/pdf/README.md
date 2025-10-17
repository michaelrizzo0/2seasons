# Invoice PDF Generation

Professional invoice PDF generation system for 2Seasons HVAC using React-PDF.

## Features

- ✅ Professional branded invoice layout
- ✅ Color-coded status badges (Paid, Unpaid, Overdue, Partial)
- ✅ Watermark for unpaid/overdue invoices
- ✅ Detailed line items with quantities and pricing
- ✅ Tax and discount calculations
- ✅ Customer and company information
- ✅ Payment instructions and terms
- ✅ Late payment policy display
- ✅ Configurable company branding

## Files

```
src/lib/
├── pdf/
│   ├── invoice-generator.tsx    # React-PDF invoice component
│   └── README.md                # This file
├── invoices/
│   └── get-invoice-data.ts      # Database query helpers
└── company-info.ts              # Company branding constants
```

## API Endpoints

### Employee Access
```
GET /api/employee/invoices/[id]/pdf
```
Requires employee authentication with financial dashboard access.

### Customer Access
```
GET /api/customer/invoices/[id]/pdf
```
Requires customer authentication and validates invoice ownership.

## Usage

### Generating a PDF Programmatically

```typescript
import { renderToStream, renderToFile } from '@react-pdf/renderer';
import { InvoicePDF } from '@/lib/pdf/invoice-generator';
import { getInvoiceData } from '@/lib/invoices/get-invoice-data';
import React from 'react';

// Fetch invoice data
const invoiceData = await getInvoiceData('invoice-id');

// Generate PDF stream (for API responses)
const pdfComponent = React.createElement(InvoicePDF, { data: invoiceData });
const stream = await renderToStream(pdfComponent);

// Or save to file (for server-side operations)
await renderToFile(pdfComponent, 'invoice.pdf');
```

### Downloading from Frontend

```typescript
// Employee download
async function downloadInvoicePDF(invoiceId: string) {
  const response = await fetch(`/api/employee/invoices/${invoiceId}/pdf`);
  const blob = await response.blob();

  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `invoice-${invoiceId}.pdf`;
  a.click();
  window.URL.revokeObjectURL(url);
}

// Customer download
async function downloadCustomerInvoice(invoiceId: string) {
  const response = await fetch(`/api/customer/invoices/${invoiceId}/pdf`);
  // ... same as above
}
```

## Invoice Data Structure

```typescript
interface InvoiceData {
  invoice: {
    id: string;
    invoice_number: string;
    invoice_date: string;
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
```

## Customization

### Company Information

Update `/src/lib/company-info.ts` to customize:
- Company name and tagline
- Contact information (phone, email, website)
- Business address
- Brand colors
- Payment terms and policies
- Logo path

### PDF Styling

Modify styles in `/src/lib/pdf/invoice-generator.tsx`:
- Colors: `COMPANY_INFO.primaryColor` and `COMPANY_INFO.secondaryColor`
- Fonts: Change `fontFamily` in StyleSheet
- Layout: Adjust spacing, padding, and margins
- Table: Modify column widths and borders

### Invoice Template

The PDF template includes:
- **Header**: Logo and company info
- **Invoice Title**: Large "INVOICE" text with number
- **Details Section**: Bill To and Invoice Details
- **Line Items Table**: Description, Qty, Unit Price, Total
- **Totals Section**: Subtotal, Tax, Discount, Total
- **Balance Due**: Highlighted balance with status
- **Payment Info**: Payment methods and instructions
- **Footer**: Thank you message and company details

## Status Badges

Invoices display color-coded status badges:
- **PAID** (Green): Invoice fully paid
- **UNPAID** (Orange): Invoice not yet paid, not overdue
- **OVERDUE** (Red): Payment past due date
- **PARTIAL** (Blue): Partial payment received

## Watermarks

Overdue unpaid invoices display a diagonal "UNPAID" watermark in the background.

## Testing

Run the test script to generate sample PDFs:

```bash
npx tsx scripts/test-pdf-generation.ts
```

This creates sample PDFs in `test-pdfs/` directory with different statuses.

## Email Integration

To send invoices via email with PDF attachments:

```typescript
import { renderToBuffer } from '@react-pdf/renderer';
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

// Generate PDF buffer
const pdfComponent = React.createElement(InvoicePDF, { data: invoiceData });
const pdfBuffer = await renderToBuffer(pdfComponent);

// Send email with attachment
await resend.emails.send({
  from: 'invoices@2seasonshvac.com',
  to: customer.email,
  subject: `Invoice #${invoiceData.invoice.invoice_number}`,
  html: '<p>Please find your invoice attached.</p>',
  attachments: [
    {
      filename: `invoice-${invoiceData.invoice.invoice_number}.pdf`,
      content: pdfBuffer,
    },
  ],
});
```

## Performance

- PDF generation typically takes 100-300ms
- File sizes range from 6-15 KB for typical invoices
- Multi-page support for invoices with many line items
- Efficient streaming for API responses

## Browser Compatibility

PDFs are generated server-side and are compatible with:
- All modern browsers (download)
- Native PDF viewers
- Adobe Acrobat Reader
- Print to paper (8.5" x 11" / A4)

## Security

- Employees must have financial dashboard access
- Customers can only access their own invoices
- All PDF downloads are logged to invoice_activity table
- No sensitive data is stored in PDF URLs

## Future Enhancements

Potential improvements:
- [ ] QR code for payment lookup
- [ ] Barcode for invoice scanning
- [ ] Multi-language support
- [ ] Custom logo upload
- [ ] Template variants (minimal, detailed, etc.)
- [ ] PDF/A archival format support
- [ ] Digital signatures
- [ ] Automated email sending on invoice creation

## Troubleshooting

### PDF Generation Fails

Check that:
1. Invoice exists in database
2. Customer has required fields (name, etc.)
3. Invoice items are properly formatted
4. @react-pdf/renderer is installed

### Missing Logo

If logo doesn't appear:
1. Verify `/public/images/2seasons-logo.png` exists
2. Check image file format (PNG, JPG supported)
3. Ensure image dimensions are reasonable (< 500KB)

### Styling Issues

If PDF looks incorrect:
1. Check StyleSheet definitions
2. Verify color codes are valid hex values
3. Ensure font families are supported
4. Test with sample data first

## Support

For issues or questions about PDF generation:
1. Check the test script output
2. Review error logs in console
3. Validate invoice data structure
4. Ensure all dependencies are installed

## Dependencies

- `@react-pdf/renderer` - PDF generation library
- `react` - Required for React-PDF components
- Next.js API routes - Server-side rendering
- Supabase - Database queries
