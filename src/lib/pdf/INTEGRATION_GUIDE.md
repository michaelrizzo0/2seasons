# Invoice PDF Integration Guide

Step-by-step guide to integrate the PDF generation feature into existing invoice pages.

## Prerequisites

Ensure packages are installed:
```bash
npm install jspdf jspdf-autotable qrcode
npm install --save-dev @types/jspdf @types/qrcode
```

## Integration Steps

### Step 1: Add PDF Actions to Invoice List

**File**: Any invoice list page (e.g., `/src/app/employee/(authenticated)/invoices/page.tsx`)

```tsx
import { InvoicePDFActions } from '@/components/invoices/InvoicePDFPreview';

// In your table row or card
<InvoicePDFActions
  invoiceId={invoice.id}
  invoiceNumber={invoice.invoice_number}
/>
```

### Step 2: Add PDF Preview Modal to Invoice Details

**File**: Invoice detail page (e.g., `/src/app/employee/(authenticated)/invoices/[id]/page.tsx`)

```tsx
import { useState } from 'react';
import InvoicePDFPreview from '@/components/invoices/InvoicePDFPreview';

function InvoiceDetailPage({ invoice }) {
  const [showPDFModal, setShowPDFModal] = useState(false);

  return (
    <div>
      {/* Your existing invoice details */}

      {/* Add PDF preview button */}
      <button onClick={() => setShowPDFModal(true)}>
        Preview PDF
      </button>

      {/* PDF Modal */}
      <InvoicePDFPreview
        invoiceId={invoice.id}
        invoiceNumber={invoice.invoice_number}
        isOpen={showPDFModal}
        onClose={() => setShowPDFModal(false)}
      />
    </div>
  );
}
```

### Step 3: Add Direct PDF Download Button

```tsx
function DownloadButton({ invoice }) {
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      const response = await fetch(`/api/invoices/${invoice.id}/pdf?download=true`);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `invoice-${invoice.invoice_number}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Download failed:', error);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <button onClick={handleDownload} disabled={isDownloading}>
      {isDownloading ? 'Downloading...' : 'Download PDF'}
    </button>
  );
}
```

### Step 4: Add Email Invoice Button

```tsx
function EmailButton({ invoice }) {
  const [isSending, setIsSending] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleEmail = async () => {
    setIsSending(true);
    try {
      const response = await fetch(`/api/invoices/${invoice.id}/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      if (response.ok) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 5000);
      }
    } catch (error) {
      console.error('Email failed:', error);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <>
      <button onClick={handleEmail} disabled={isSending}>
        {isSending ? 'Sending...' : 'Email Invoice'}
      </button>
      {success && <span>Email sent successfully!</span>}
    </>
  );
}
```

### Step 5: Replace Existing PDF Implementation (If Any)

If you have existing PDF components:

**Old Implementation** (React-PDF):
```tsx
import { PDFDownloadLink } from '@react-pdf/renderer';
import InvoicePDFDocument from './InvoicePDF';

<PDFDownloadLink document={<InvoicePDFDocument invoice={invoice} />}>
  Download
</PDFDownloadLink>
```

**New Implementation** (jsPDF):
```tsx
import { InvoicePDFActions } from '@/components/invoices/InvoicePDFPreview';

<InvoicePDFActions
  invoiceId={invoice.id}
  invoiceNumber={invoice.invoice_number}
  onPreview={() => setShowPreview(true)}
/>
```

## Complete Example: Invoice Detail Page

```tsx
"use client";

import { useState } from 'react';
import InvoicePDFPreview, { InvoicePDFActions } from '@/components/invoices/InvoicePDFPreview';
import type { Invoice } from '@/types/invoice';

interface InvoiceDetailPageProps {
  invoice: Invoice;
}

export default function InvoiceDetailPage({ invoice }: InvoiceDetailPageProps) {
  const [showPDFPreview, setShowPDFPreview] = useState(false);

  return (
    <div className="max-w-7xl mx-auto p-6">
      {/* Header with PDF Actions */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Invoice #{invoice.invoice_number}
            </h1>
            <p className="text-gray-600 mt-1">
              Issued: {new Date(invoice.invoice_date).toLocaleDateString()}
            </p>
          </div>

          {/* PDF Action Buttons */}
          <InvoicePDFActions
            invoiceId={invoice.id}
            invoiceNumber={invoice.invoice_number}
            onPreview={() => setShowPDFPreview(true)}
          />
        </div>
      </div>

      {/* Invoice Details */}
      <div className="bg-white rounded-lg shadow-md p-6">
        {/* Your existing invoice details UI */}
        <div className="space-y-4">
          <div>
            <h2 className="text-xl font-semibold mb-2">Customer</h2>
            <p>{invoice.customer?.first_name} {invoice.customer?.last_name}</p>
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-2">Items</h2>
            {/* Line items table */}
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-2">Total</h2>
            <p className="text-2xl font-bold">${invoice.total.toFixed(2)}</p>
          </div>
        </div>
      </div>

      {/* PDF Preview Modal */}
      <InvoicePDFPreview
        invoiceId={invoice.id}
        invoiceNumber={invoice.invoice_number}
        isOpen={showPDFPreview}
        onClose={() => setShowPDFPreview(false)}
      />
    </div>
  );
}
```

## Customer Portal Integration

For customer-facing invoice pages:

```tsx
// src/app/customer/(authenticated)/invoices/[id]/page.tsx
"use client";

import { useState } from 'react';
import InvoicePDFPreview from '@/components/invoices/InvoicePDFPreview';

export default function CustomerInvoicePage({ invoice }) {
  const [showPDF, setShowPDF] = useState(false);

  return (
    <div>
      <h1>Your Invoice</h1>

      {/* Simple action buttons for customers */}
      <div className="flex gap-2">
        <button onClick={() => setShowPDF(true)}>
          View PDF
        </button>

        <a
          href={`/api/invoices/${invoice.id}/pdf?download=true`}
          download
        >
          Download PDF
        </a>
      </div>

      <InvoicePDFPreview
        invoiceId={invoice.id}
        invoiceNumber={invoice.invoice_number}
        isOpen={showPDF}
        onClose={() => setShowPDF(false)}
      />
    </div>
  );
}
```

## API Route Configuration

The PDF endpoints work with both employee and customer authentication:

**Employee Endpoint** (existing):
```
/api/employee/invoices/[id]/pdf
```

**Customer Endpoint** (existing):
```
/api/customer/invoices/[id]/pdf
```

**Universal Endpoint** (new):
```
/api/invoices/[id]/pdf
```

All endpoints share the same functionality but enforce different authorization rules.

## Styling Integration

The components use Tailwind CSS and match the existing design system:

```tsx
// Customize button styles
<InvoicePDFActions
  invoiceId={invoice.id}
  invoiceNumber={invoice.invoice_number}
  onPreview={() => setShowPreview(true)}
  // The component uses your existing Tailwind classes
/>
```

## Mobile Responsiveness

The PDF preview modal is fully responsive:

- **Desktop**: Full modal with preview
- **Tablet**: Responsive modal sizing
- **Mobile**: Fullscreen modal, optimized buttons

No additional configuration needed.

## Error Handling

The components include built-in error handling:

```tsx
// Error states are handled automatically
<InvoicePDFPreview
  invoiceId={invoice.id}
  invoiceNumber={invoice.invoice_number}
  isOpen={showModal}
  onClose={() => setShowModal(false)}
  // Shows error UI if PDF generation fails
  // Includes retry button
  // Displays user-friendly error messages
/>
```

## Testing Integration

After integration, test these scenarios:

1. **Preview PDF**: Click preview button, verify modal opens
2. **Download PDF**: Click download, verify file downloads
3. **Email PDF**: Click email, verify email is sent
4. **Print PDF**: Click print, verify print dialog opens
5. **Error Handling**: Test with invalid invoice ID
6. **Authorization**: Test with customer vs employee accounts
7. **Long Invoices**: Test with 50+ line items
8. **Different Statuses**: Test paid, unpaid, overdue, partial

## Performance Considerations

1. **Lazy Loading**: The PDF is generated only when requested
2. **Caching**: Use browser caching for frequently accessed PDFs
3. **Server-side Generation**: For large invoices, generate on server
4. **Rate Limiting**: Implement rate limits on PDF endpoints

## Rollback Plan

If you need to rollback to the old implementation:

1. Keep the old PDF components
2. Use feature flags to toggle between implementations
3. Gradually migrate pages one at a time

```tsx
// Feature flag example
const USE_NEW_PDF = process.env.NEXT_PUBLIC_USE_NEW_PDF === 'true';

{USE_NEW_PDF ? (
  <InvoicePDFActions invoiceId={invoice.id} invoiceNumber={invoice.invoice_number} />
) : (
  <OldPDFComponent invoice={invoice} />
)}
```

## Monitoring and Logging

The system automatically logs PDF activities:

- PDF generation requests
- Email sends
- Download actions
- Errors and failures

Check logs in:
- `invoice_activity` table
- Server logs
- Error tracking service (if configured)

## Common Issues

### Issue: PDF doesn't generate
**Solution**: Check console for errors, verify invoice data structure

### Issue: Email not sending
**Solution**: Verify email configuration, check customer email exists

### Issue: Authorization errors
**Solution**: Check user permissions, verify session is valid

### Issue: Styling issues
**Solution**: Ensure Tailwind CSS is properly configured

## Support

For issues or questions:
1. Check `/src/lib/pdf/INVOICE_PDF_GUIDE.md`
2. Review `/src/lib/pdf/QUICK_REFERENCE.md`
3. Test with `/src/lib/pdf/test-invoice-pdf.ts`
4. Check existing implementations in `/src/components/invoices/`

## Next Steps

After integration:
1. Test thoroughly in development
2. Get user feedback
3. Monitor performance
4. Adjust styling as needed
5. Add custom features if required

---

**Integration Complete!** Your invoice pages now have professional PDF generation capabilities.
