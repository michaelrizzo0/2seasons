"use client";

import { useRef, useEffect, useState } from "react";
import SignatureCanvas from "react-signature-canvas";

interface SignaturePadProps {
  onSave: (dataURL: string) => void;
  onClear?: () => void;
  width?: number;
  height?: number;
  className?: string;
}

export function SignaturePad({
  onSave,
  onClear,
  width = 500,
  height = 200,
  className = "",
}: SignaturePadProps) {
  const sigPadRef = useRef<SignatureCanvas>(null);
  const [isEmpty, setIsEmpty] = useState(true);

  const handleClear = () => {
    sigPadRef.current?.clear();
    setIsEmpty(true);
    if (onClear) onClear();
  };

  const handleSave = () => {
    if (sigPadRef.current && !sigPadRef.current.isEmpty()) {
      const dataURL = sigPadRef.current.toDataURL("image/png");
      onSave(dataURL);
    }
  };

  const handleEnd = () => {
    setIsEmpty(sigPadRef.current?.isEmpty() ?? true);
  };

  return (
    <div className={`flex flex-col gap-4 ${className}`}>
      {/* Signature Canvas */}
      <div className="border-2 border-white/20 rounded-xl bg-white overflow-hidden">
        <SignatureCanvas
          ref={sigPadRef}
          canvasProps={{
            width,
            height,
            className: "signature-canvas",
          }}
          backgroundColor="#FFFFFF"
          penColor="#000000"
          onEnd={handleEnd}
        />
      </div>

      {/* Instructions */}
      <div className="text-sm text-white/60 text-center">
        {isEmpty ? "Sign above using your mouse or touch screen" : "Signature captured"}
      </div>

      {/* Action Buttons */}
      <div className="flex gap-3">
        <button
          onClick={handleClear}
          disabled={isEmpty}
          className="flex-1 btn btn-outline"
        >
          Clear
        </button>
        <button
          onClick={handleSave}
          disabled={isEmpty}
          className="flex-1 btn btn-primary"
        >
          Save Signature
        </button>
      </div>
    </div>
  );
}

// Signature Display Component
export function SignatureDisplay({
  signatureURL,
  onRemove,
  className = "",
}: {
  signatureURL: string;
  onRemove?: () => void;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <div className="border-2 border-white/20 rounded-xl bg-white p-4">
        <img
          src={signatureURL}
          alt="Signature"
          className="max-w-full h-auto"
        />
      </div>
      {onRemove && (
        <button
          onClick={onRemove}
          className="absolute top-2 right-2 bg-red-500 hover:bg-red-600 text-white rounded-full p-2 transition"
          title="Remove signature"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
    </div>
  );
}
