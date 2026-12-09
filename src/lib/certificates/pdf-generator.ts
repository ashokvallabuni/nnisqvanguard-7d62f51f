import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import QRCode from "qrcode";
import fs from "fs";
import path from "path";

export interface CertificateData {
  certificateNumber: string;
  verificationCode?: string;
  recipientName: string;
  courseTitle: string;
  categoryOrTrack?: string;
  completionDate: string; // ISO 8601 or date string
  finalScore?: number | null;
  verificationUrl: string;
}

export async function generateCertificatePdf(data: CertificateData): Promise<Uint8Array> {
  // Landscape A4: 841.89 x 595.28 points
  const width = 841.89;
  const height = 595.28;

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(`NISQ Vanguard Certificate - ${data.certificateNumber}`);
  pdfDoc.setAuthor("NISQ Vanguard — Defence Technologies");
  pdfDoc.setSubject(`Course Completion Certificate: ${data.courseTitle}`);
  pdfDoc.setKeywords(["nisq vanguard", "defence technologies", "academy", "certificate", "verified"]);

  const page = pdfDoc.addPage([width, height]);

  const helvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const helveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const helveticaOblique = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);
  const timesBold = await pdfDoc.embedFont(StandardFonts.TimesRomanBold);
  const timesItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

  // Corporate Light-First Enterprise Palette (Warm White, Deep Navy, Steel Blue, Slate)
  const cWarmWhite = rgb(252 / 255, 253 / 255, 255 / 255); // #FCFDFF
  const cPureWhite = rgb(1, 1, 1); // #FFFFFF
  const cNavy = rgb(30 / 255, 58 / 255, 95 / 255); // #1E3A5F
  const cDeepNavy = rgb(21 / 255, 44 / 255, 74 / 255); // #152C4A
  const cSteelBlue = rgb(43 / 255, 91 / 255, 132 / 255); // #2B5B84
  const cIceBlue = rgb(239 / 255, 246 / 255, 255 / 255); // #EFF6FF
  const cInk = rgb(15 / 255, 23 / 255, 42 / 255); // #0F172A
  const cMuted = rgb(71 / 255, 85 / 255, 105 / 255); // #475569
  const cBorder = rgb(203 / 255, 213 / 255, 225 / 255); // #CBD5E1

  // 1. Warm-White Page Background
  page.drawRectangle({
    x: 0,
    y: 0,
    width,
    height,
    color: cWarmWhite,
  });

  // Top & Bottom Navy Executive Accent Bars
  page.drawRectangle({ x: 0, y: height - 10, width, height: 10, color: cNavy });
  page.drawRectangle({ x: 0, y: 0, width, height: 10, color: cNavy });

  // Outer Frame Card (Pure White with Deep Navy Border)
  page.drawRectangle({
    x: 24,
    y: 24,
    width: width - 48,
    height: height - 48,
    color: cPureWhite,
    borderColor: cNavy,
    borderWidth: 2,
  });

  // Inner Refined Double Border
  page.drawRectangle({
    x: 34,
    y: 34,
    width: width - 68,
    height: height - 68,
    borderColor: cBorder,
    borderWidth: 1,
  });

  // Subtle Navy Corner Brackets
  const cornerLen = 18;
  const corners = [
    { x: 42, y: 42, dx: 1, dy: 1 },
    { x: width - 42, y: 42, dx: -1, dy: 1 },
    { x: 42, y: height - 42, dx: 1, dy: -1 },
    { x: width - 42, y: height - 42, dx: -1, dy: -1 },
  ];
  for (const c of corners) {
    page.drawLine({
      start: { x: c.x, y: c.y },
      end: { x: c.x + c.dx * cornerLen, y: c.y },
      thickness: 1.5,
      color: cNavy,
    });
    page.drawLine({
      start: { x: c.x, y: c.y },
      end: { x: c.x, y: c.y + c.dy * cornerLen },
      thickness: 1.5,
      color: cNavy,
    });
  }

  // 2. Embed Official NISQ Vanguard Wolf-and-Shield Logo (Watermark + Header Crest, aspect-ratio preserved)
  let logoImage: Awaited<ReturnType<typeof pdfDoc.embedPng>> | null = null;
  try {
    const logoCandidates = [
      path.resolve(process.cwd(), "public", "assets", "nisq-logo.png"),
      path.resolve(process.cwd(), ".vercel", "output", "static", "assets", "nisq-logo.png"),
    ];
    const logoPath = logoCandidates.find((p) => fs.existsSync(p));
    if (logoPath) {
      const logoBytes = fs.readFileSync(logoPath);
      logoImage = await pdfDoc.embedPng(logoBytes);

      // Subtle low-opacity centered background watermark preserving original aspect ratio
      const wmDims = logoImage.scaleToFit(320, 320);
      page.drawImage(logoImage, {
        x: (width - wmDims.width) / 2,
        y: (height - wmDims.height) / 2 - 10,
        width: wmDims.width,
        height: wmDims.height,
        opacity: 0.055,
      });

      // Crisp top-center brand crest preserving original aspect ratio
      const headerDims = logoImage.scaleToFit(56, 56);
      page.drawImage(logoImage, {
        x: (width - headerDims.width) / 2,
        y: height - 106,
        width: headerDims.width,
        height: headerDims.height,
      });
    }
  } catch {
    // Non-fatal fallback if logo asset cannot be read in serverless runtime
  }

  // Helper for centered text
  const drawCentered = (text: string, y: number, font: any, size: number, color: any) => {
    const textWidth = font.widthOfTextAtSize(text, size);
    page.drawText(text, {
      x: (width - textWidth) / 2,
      y,
      size,
      font,
      color,
    });
  };

  // 3. Institutional Header
  drawCentered(
    "NISQ VANGUARD — DEFENCE TECHNOLOGIES",
    height - 124,
    helveticaBold,
    11.5,
    cNavy,
  );
  drawCentered(
    "ACADEMY  •  OFFICIAL VERIFIED CREDENTIAL",
    height - 139,
    helvetica,
    8.5,
    cSteelBlue,
  );

  // Header Divider Rule
  page.drawLine({
    start: { x: 110, y: height - 152 },
    end: { x: width - 110, y: height - 152 },
    thickness: 0.9,
    color: cBorder,
  });

  // 4. Main Certificate Title & Recipient
  drawCentered("CERTIFICATE OF COMPLETION", height - 190, timesBold, 28, cDeepNavy);
  drawCentered("This certifies that", height - 218, timesItalic, 12.5, cMuted);

  // Recipient Display Name (prominent, crisp Navy)
  const displayName = data.recipientName.trim() || "Verified Learner";
  drawCentered(displayName, height - 256, helveticaBold, 24, cInk);

  const nameWidth = Math.min(helveticaBold.widthOfTextAtSize(displayName, 24), 460);
  page.drawLine({
    start: { x: (width - nameWidth) / 2 - 24, y: height - 266 },
    end: { x: (width + nameWidth) / 2 + 24, y: height - 266 },
    thickness: 1.2,
    color: cNavy,
  });

  drawCentered(
    "has successfully completed all required modules, practical exercises, and verified assessments in",
    height - 290,
    helvetica,
    10.5,
    cMuted,
  );

  // Course Title (word-wrapped cleanly across up to 2 lines)
  const maxChars = 54;
  if (data.courseTitle.length > maxChars) {
    const words = data.courseTitle.split(" ");
    let line1 = "";
    let line2 = "";
    for (const w of words) {
      if ((line1 + " " + w).trim().length <= maxChars) {
        line1 = (line1 + " " + w).trim();
      } else {
        line2 = (line2 + " " + w).trim();
      }
    }
    drawCentered(line1, height - 322, helveticaBold, 17, cDeepNavy);
    drawCentered(line2, height - 344, helveticaBold, 17, cDeepNavy);
  } else {
    drawCentered(data.courseTitle, height - 328, helveticaBold, 18.5, cDeepNavy);
  }

  // Category / Track Pill
  if (data.categoryOrTrack) {
    const trackLabel = data.categoryOrTrack.toUpperCase();
    const trackW = helveticaBold.widthOfTextAtSize(trackLabel, 8.5);
    const pillW = trackW + 24;
    page.drawRectangle({
      x: (width - pillW) / 2,
      y: height - 371,
      width: pillW,
      height: 18,
      color: cIceBlue,
      borderColor: cBorder,
      borderWidth: 0.75,
    });
    drawCentered(trackLabel, height - 365, helveticaBold, 8.5, cNavy);
  }

  // Bottom Separator
  page.drawLine({
    start: { x: 68, y: 162 },
    end: { x: width - 68, y: 162 },
    thickness: 0.85,
    color: cBorder,
  });

  // 5. Left Column: Completion Date & Verified Score
  const formattedDate = new Date(data.completionDate).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  page.drawText("COMPLETION DATE", {
    x: 72,
    y: 138,
    size: 7.5,
    font: helveticaBold,
    color: cMuted,
  });
  page.drawText(formattedDate, {
    x: 72,
    y: 123,
    size: 10.5,
    font: helveticaBold,
    color: cInk,
  });

  if (data.finalScore !== undefined && data.finalScore !== null) {
    page.drawText("VERIFIED ASSESSMENT SCORE", {
      x: 72,
      y: 101,
      size: 7.5,
      font: helveticaBold,
      color: cMuted,
    });
    page.drawText(`${data.finalScore}% (VERIFIED PASS)`, {
      x: 72,
      y: 86,
      size: 9.5,
      font: helveticaBold,
      color: cNavy,
    });
  }

  // 6. Center Column: Certificate ID, Verification Code & Authorized Issuer Area
  const idLabel = "CERTIFICATE NUMBER";
  const idLabelW = helveticaBold.widthOfTextAtSize(idLabel, 7.5);
  page.drawText(idLabel, {
    x: (width - idLabelW) / 2,
    y: 138,
    size: 7.5,
    font: helveticaBold,
    color: cMuted,
  });
  drawCentered(data.certificateNumber, 123, helveticaBold, 10, cNavy);

  if (data.verificationCode) {
    const codeText = `Verification Code: ${data.verificationCode}`;
    drawCentered(codeText, 108, helvetica, 8, cSteelBlue);
  }

  // Authorized Signature Block (clean institutional block, no fabricated signatures)
  page.drawLine({
    start: { x: width / 2 - 115, y: 84 },
    end: { x: width / 2 + 115, y: 84 },
    thickness: 0.8,
    color: cNavy,
  });
  drawCentered(
    "NISQ VANGUARD — DEFENCE TECHNOLOGIES ACADEMY",
    71,
    helveticaBold,
    8,
    cInk,
  );
  drawCentered(
    "Authorized Credential Issuance & Verification Authority",
    59,
    helveticaOblique,
    7.5,
    cMuted,
  );

  // 7. Right Column: High-Contrast Verification QR Code
  try {
    const qrDataUrl = await QRCode.toDataURL(data.verificationUrl, {
      errorCorrectionLevel: "M",
      margin: 1,
      width: 150,
      color: {
        dark: "#1E3A5F",
        light: "#FFFFFF",
      },
    });
    const base64Data = qrDataUrl.replace(/^data:image\/png;base64,/, "");
    const qrBuffer = Buffer.from(base64Data, "base64");
    const qrImage = await pdfDoc.embedPng(qrBuffer);

    page.drawRectangle({
      x: width - 152,
      y: 66,
      width: 78,
      height: 78,
      color: cPureWhite,
      borderColor: cBorder,
      borderWidth: 0.75,
    });

    page.drawImage(qrImage, {
      x: width - 149,
      y: 69,
      width: 72,
      height: 72,
    });

    const qrNote = "Scan to verify";
    const qrNoteWidth = helveticaBold.widthOfTextAtSize(qrNote, 7);
    page.drawText(qrNote, {
      x: width - 152 + (78 - qrNoteWidth) / 2,
      y: 54,
      size: 7,
      font: helveticaBold,
      color: cNavy,
    });
  } catch {
    // Non-fatal QR fallback
  }

  // Footer Public Verification URL
  const verifyUrlText = `Verify authenticity: ${data.verificationUrl}`;
  drawCentered(verifyUrlText, 44, helvetica, 7, cSteelBlue);

  return await pdfDoc.save();
}
