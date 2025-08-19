import path from 'node:path';
import fs from 'fs/promises';

import dotenv from 'dotenv';

dotenv.config({
  path: path.resolve(`.env.${process.env.NODE_ENV}`),
});

async function uploadFile(buffer, filename, saveDirectory = 'public/uploads') {
  // Ensure the save directory exists
  const fullSavePath = path.resolve(saveDirectory);

  try {
    // Use fs.promises.mkdir to create the directory.
    // The `recursive: true` option ensures parent directories are also created if they don't exist.
    await fs.mkdir(fullSavePath, { recursive: true });
    console.log(`Ensured directory exists: ${fullSavePath}`);

    // Define the full file path including the directory and filename
    const filePath = path.join(fullSavePath, filename);

    // Use fs.promises.writeFile to write the buffer to the specified file.
    // This method returns a Promise, so we can await its completion.
    await fs.writeFile(filePath, buffer);
    console.log(`Image buffer successfully written to ${filePath}`);

    // Get the domain from process.env.
    const PORT = process.env.PORT;
    const PROTOCOL = process.env.PROTOCOL || 'http';
    const DOMAIN = process.env.DOMAIN;
    const domain = DOMAIN
      ? `${PROTOCOL}://${DOMAIN}${PORT ? `:${PORT}` : ''}`
      : 'http://localhost:3200';

    // Construct the URL. Assuming 'uploads' is publicly accessible.
    const fileUrl = `${domain}/${saveDirectory}/${filename}`;
    console.log(`File URL: ${fileUrl}`);

    return fileUrl; // Return the URL on success
  } catch (err) {
    // Catch any errors that occur during directory creation or file writing
    console.error(
      `Error saving image file to ${fullSavePath}/${filename}:`,
      err
    );
    throw err; // Re-throw the error so the caller can handle it
  }
}

export default uploadFile;
