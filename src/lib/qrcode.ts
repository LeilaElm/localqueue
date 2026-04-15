import QRCode from "qrcode";

type GenerateQrPngInput = {
  value: string;
  size?: number;
  margin?: number;
};

/**
 * Generates a PNG data URL QR code.
 */
export async function generateQrCodeDataUrl({
  value,
  size = 512,
  margin = 1,
}: GenerateQrPngInput) {
  return QRCode.toDataURL(value, {
    type: "image/png",
    width: size,
    margin,
    errorCorrectionLevel: "M",
  });
}
