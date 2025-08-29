function multipartConfig() {
  return {
    attachFieldsToBody: 'keyValues',
    limits: { files: 1, fileSize: 20 * 1024 * 1024 },
    async onFile(part) {
      const buffer = await part.toBuffer();
      part.value = {
        type: part.type,
        fieldname: part.fieldname,
        filename: part.filename,
        encoding: part.encoding,
        mimetype: part.mimetype,
        buffer,
        size: buffer.length,
      };
    },
  };
}

export default multipartConfig;
