const pdfParse = require("pdf-parse");
const apiError = require("./apiError");

const EXTRACTION_TIMEOUT_MS = 20000;

function withTimeout(promise, ms) {
    let timer;
    const timeout = new Promise((_, reject) => {
        timer = setTimeout(
            () => reject(new apiError(422, "This PDF took too long to read. Try re-exporting it as a simple PDF.")),
            ms
        );
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

async function extractPdfText(buffer) {
    if (buffer.subarray(0, 4).toString() !== "%PDF") {
        throw new apiError(400, "Only valid PDF files are allowed.");
    }

    const parser = new pdfParse.PDFParse(Uint8Array.from(buffer));

    try {
        const result = await withTimeout(parser.getText(), EXTRACTION_TIMEOUT_MS);
        return { text: result.text || "", pageCount: result.total ?? null };
    } catch (error) {
        if (error instanceof apiError) throw error;
        throw new apiError(422, "Could not read this PDF. It may be corrupted or password-protected.");
    } finally {
        // Not awaited: cleanup must never be able to block the response.
        Promise.resolve(parser.destroy?.()).catch(() => {});
    }
}

module.exports = { extractPdfText };