import { PDFParse } from "pdf-parse";

export async function extractPdf(buffer) {
  const parser = new PDFParse({ data: buffer });

  try {
    const info = await parser.getInfo();
    const textResult = await parser.getText();
    const pages = (textResult.pages || []).map((page) => ({
      pageNumber: page.num,
      text: page.text || "",
    }));
    const text = pages.map((page) => page.text).join("\n\n");

    if (pages.every((page) => page.text.trim().length === 0)) {
      throw new Error("no_extractable_text");
    }

    return {
      pageCount: info?.total || pages.length,
      charCount: text.length,
      text,
      pages,
    };
  } catch (error) {
    if (error?.name === "PasswordException" || /password/i.test(error?.message || "")) {
      throw new Error("password_protected_pdf");
    }
    if (error?.message === "no_extractable_text") {
      throw error;
    }
    throw new Error("invalid_pdf");
  } finally {
    try {
      await parser.destroy();
    } catch {
      // Ignore cleanup errors.
    }
  }
}
