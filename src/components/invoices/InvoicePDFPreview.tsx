"use client";

/**
 * Invoice PDF Preview Component
 * Provides a modal interface to preview, download, email, and print invoices
 *
 * Features:
 * - PDF preview in modal
 * - Download button
 * - Email invoice button (triggers email with PDF attachment)
 * - Print button
 * - Loading states
 * - Error handling
 */

import { useState, useEffect } from 'react';
import { X, Download, Mail, Printer, FileText, Loader2 } from 'lucide-react';
import { logger } from '@/lib/logger';

interface InvoicePDFPreviewProps {
  invoiceId: string;
  invoiceNumber: string;
  isOpen: boolean;
  onClose: () => void;
}

export default function InvoicePDFPreview({
  invoiceId,
  invoiceNumber,
  isOpen,
  onClose,
}: InvoicePDFPreviewProps) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailSuccess, setEmailSuccess] = useState(false);

  // Generate PDF URL when modal opens
  useEffect(() => {
    if (isOpen && !pdfUrl) {
      loadPDF();
    }

    // Cleanup on unmount
    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, [isOpen, invoiceId]);

  const loadPDF = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/invoices/${invoiceId}/pdf`);

      if (!response.ok) {
        throw new Error('Failed to generate PDF');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      setPdfUrl(url);
    } catch (err: any) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Error loading PDF');
      setError(err.message || 'Failed to load PDF preview');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDownload = async () => {
    try {
      const response = await fetch(`/api/invoices/${invoiceId}/pdf?download=true`);

      if (!response.ok) {
        throw new Error('Failed to download PDF');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice-${invoiceNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Error downloading PDF');
      setError('Failed to download PDF');
    }
  };

  const handleEmail = async () => {
    setIsSendingEmail(true);
    setError(null);
    setEmailSuccess(false);

    try {
      // Check which API endpoint to use based on current user type
      const endpoint = window.location.pathname.includes('/employee/')
        ? `/api/employee/invoices/${invoiceId}/send-email`
        : `/api/invoices/${invoiceId}/email`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          includePaymentHistory: true,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to send email');
      }

      setEmailSuccess(true);
      setTimeout(() => setEmailSuccess(false), 5000);
    } catch (err: any) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Error sending email');
      setError(err.message || 'Failed to send invoice email');
    } finally {
      setIsSendingEmail(false);
    }
  };

  const handlePrint = () => {
    if (pdfUrl) {
      const printWindow = window.open(pdfUrl, '_blank');
      if (printWindow) {
        printWindow.addEventListener('load', () => {
          printWindow.print();
        });
      }
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-6xl h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center gap-3">
            <FileText className="w-6 h-6 text-blue-600" />
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Invoice #{invoiceNumber}
              </h2>
              <p className="text-sm text-gray-500">PDF Preview</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
            aria-label="Close"
          >
            <X className="w-6 h-6 text-gray-600" />
          </button>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 p-4 border-b bg-gray-50">
          <button
            onClick={handleDownload}
            disabled={isLoading || !pdfUrl}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Download className="w-4 h-4" />
            Download PDF
          </button>

          <button
            onClick={handleEmail}
            disabled={isSendingEmail || isLoading || !pdfUrl}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isSendingEmail ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Mail className="w-4 h-4" />
                Email Invoice
              </>
            )}
          </button>

          <button
            onClick={handlePrint}
            disabled={isLoading || !pdfUrl}
            className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>

          {emailSuccess && (
            <div className="ml-4 px-4 py-2 bg-green-100 text-green-800 rounded-lg text-sm font-medium">
              Email sent successfully!
            </div>
          )}
        </div>

        {/* PDF Content */}
        <div className="flex-1 overflow-hidden bg-gray-100 p-4">
          {isLoading && (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
                <p className="text-gray-600 font-medium">Generating PDF...</p>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center justify-center h-full">
              <div className="text-center max-w-md">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <X className="w-8 h-8 text-red-600" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  Error Loading PDF
                </h3>
                <p className="text-gray-600 mb-4">{error}</p>
                <button
                  onClick={loadPDF}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Try Again
                </button>
              </div>
            </div>
          )}

          {!isLoading && !error && pdfUrl && (
            <iframe
              src={pdfUrl}
              className="w-full h-full rounded-lg border border-gray-300 shadow-inner"
              title="Invoice PDF Preview"
            />
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t bg-gray-50 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Quick Action Buttons Component
 * Provides quick access to PDF actions without opening the modal
 */
interface InvoicePDFActionsProps {
  invoiceId: string;
  invoiceNumber: string;
  onPreview?: () => void;
}

export function InvoicePDFActions({
  invoiceId,
  invoiceNumber,
  onPreview,
}: InvoicePDFActionsProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleDownload = async () => {
    setIsDownloading(true);
    setError(null);

    try {
      const response = await fetch(`/api/invoices/${invoiceId}/pdf?download=true`);

      if (!response.ok) {
        throw new Error('Failed to download PDF');
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `invoice-${invoiceNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Error downloading PDF');
      setError('Failed to download PDF');
    } finally {
      setIsDownloading(false);
    }
  };

  const handleEmail = async () => {
    setIsSendingEmail(true);
    setError(null);
    setSuccess(null);

    try {
      const endpoint = window.location.pathname.includes('/employee/')
        ? `/api/employee/invoices/${invoiceId}/send-email`
        : `/api/invoices/${invoiceId}/email`;

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to send email');
      }

      setSuccess('Email sent successfully!');
      setTimeout(() => setSuccess(null), 5000);
    } catch (err: any) {
      logger.error({ error: err.message || err, stack: err.stack }, 'Error sending email');
      setError(err.message || 'Failed to send email');
    } finally {
      setIsSendingEmail(false);
    }
  };

  return (
    <div className="flex items-center gap-2">
      {onPreview && (
        <button
          onClick={onPreview}
          className="px-3 py-1.5 text-sm bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors flex items-center gap-1.5"
          title="Preview PDF"
        >
          <FileText className="w-4 h-4" />
          Preview
        </button>
      )}

      <button
        onClick={handleDownload}
        disabled={isDownloading}
        className="px-3 py-1.5 text-sm bg-gray-600 text-white rounded hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5"
        title="Download PDF"
      >
        {isDownloading ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Download className="w-4 h-4" />
        )}
        {isDownloading ? 'Downloading...' : 'Download'}
      </button>

      <button
        onClick={handleEmail}
        disabled={isSendingEmail}
        className="px-3 py-1.5 text-sm bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5"
        title="Email Invoice"
      >
        {isSendingEmail ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Mail className="w-4 h-4" />
        )}
        {isSendingEmail ? 'Sending...' : 'Email'}
      </button>

      {error && (
        <div className="text-sm text-red-600 font-medium">{error}</div>
      )}

      {success && (
        <div className="text-sm text-green-600 font-medium">{success}</div>
      )}
    </div>
  );
}
