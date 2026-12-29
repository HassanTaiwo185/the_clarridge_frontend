// Every genuine PDF starts with "%PDF-"; a renamed file doesn't, and the server rejects it.
export async function isRealPdf(file) {
  try {
    return (await file.slice(0, 5).text()) === "%PDF-";
  } catch {
    return true; // let the server decide
  }
}

export function notRealPdfMessage(label, fileName) {
  return `Your ${label} ("${fileName}") isn't a real PDF file. Please use "Save as PDF" or "Export to PDF", then upload the new file.`;
}
