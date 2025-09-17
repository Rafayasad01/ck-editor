import model from '#models/document.model';
import HTTP_STATUS from '#utils/http-status';

const list = async (req) => {
  const data = await model.list(req);
  return {
    code: HTTP_STATUS.OK,
    message: 'Documents fetched',
    data, // { total, offset, limit, list: [...] }
  };
};

const exportChapter = async (req) => {
  const data = await model.exportChapter(req);
  return {
    code: HTTP_STATUS.OK,
    message: 'Export generated',
    data, // { docx_url, pdf_url }
  };
};

export default { list, exportChapter };
