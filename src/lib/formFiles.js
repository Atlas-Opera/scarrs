// Rules for file-upload fields, shared by the form (browser) and the submit API.
// Vercel's free plan rejects request bodies over ~4.5 MB, so files stay under 4 MB.
export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export const FILE_ACCEPT = ".pdf,.doc,.docx,.png,.jpg,.jpeg";
const ALLOWED = /\.(pdf|docx?|png|jpe?g)$/i;

export function fileProblem(file, label) {
  if (!ALLOWED.test(file.name)) return `"${label}" must be a PDF, Word document or image`;
  if (file.size > MAX_FILE_BYTES) return `"${label}" is too large (max 4 MB)`;
  return null;
}
