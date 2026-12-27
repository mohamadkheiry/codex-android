import QRCode from "qrcode";
import jsQR from "jsqr";

window.StudioCodes = {
  draw: (text) => QRCode.toDataURL(text, { width: 660, margin: 4, errorCorrectionLevel: "M" }),
  read: (pixels) => jsQR(pixels.data, pixels.width, pixels.height, {inversionAttempts: "dontInvert"})?.data,
};
