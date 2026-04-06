const SMALL_FILE_THRESHOLD = 200; // lines
const MAX_BATCH_LINES = 2000;

/**
 * Split PR files into batches for AI review.
 * - Small files (<200 lines) are grouped together up to ~2000 lines per batch
 * - Large files (>=200 lines) get their own individual batch
 */
export function createBatches(files) {
  const reviewableFiles = files.filter(f => f.content || f.patch);

  const smallFiles = [];
  const largeFiles = [];

  for (const file of reviewableFiles) {
    const lineCount = file.content ? file.content.split('\n').length : 0;
    if (lineCount >= SMALL_FILE_THRESHOLD) {
      largeFiles.push(file);
    } else {
      smallFiles.push(file);
    }
  }

  const batches = [];

  // Batch small files together
  let currentBatch = [];
  let currentLines = 0;

  for (const file of smallFiles) {
    const lineCount = file.content ? file.content.split('\n').length : (file.patch ? file.patch.split('\n').length : 0);

    if (currentLines + lineCount > MAX_BATCH_LINES && currentBatch.length > 0) {
      batches.push(currentBatch);
      currentBatch = [];
      currentLines = 0;
    }

    currentBatch.push(file);
    currentLines += lineCount;
  }

  if (currentBatch.length > 0) {
    batches.push(currentBatch);
  }

  // Each large file gets its own batch
  for (const file of largeFiles) {
    batches.push([file]);
  }

  return batches;
}
