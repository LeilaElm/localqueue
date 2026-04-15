"use client";

import { useEffect, useState } from "react";

import { generateQrCodeDataUrl } from "@/lib/qrcode";

type QRCodeDisplayProps = {
  value: string;
  size?: number;
  title?: string;
};

export function QRCodeDisplay({ value, size = 256, title }: QRCodeDisplayProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    setError(null);

    (async () => {
      try {
        const url = await generateQrCodeDataUrl({ value, size: Math.max(256, size) });
        if (isMounted) {
          setQrDataUrl(url);
        }
      } catch {
        if (isMounted) {
          setError("Impossible de generer le QR code.");
        }
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [size, value]);

  async function downloadHighRes() {
    try {
      const highResDataUrl = await generateQrCodeDataUrl({ value, size: 2048, margin: 2 });
      const link = document.createElement("a");
      link.href = highResDataUrl;
      link.download = "localqueue-qrcode.png";
      link.click();
    } catch {
      setError("Echec du telechargement.");
    }
  }

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4">
      {title ? <h3 className="text-base font-semibold text-zinc-900">{title}</h3> : null}

      <div className="mt-3 flex justify-center">
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            width={size}
            height={size}
            alt="QR Code LocalQueue"
            className="rounded-md border border-zinc-200"
          />
        ) : (
          <div className="flex h-64 w-64 items-center justify-center rounded-md border border-zinc-200 text-sm text-zinc-600">
            Generation...
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={downloadHighRes}
        className="mt-4 w-full rounded-md bg-black px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
      >
        Telecharger PNG HD
      </button>

      {error ? <p className="mt-2 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
