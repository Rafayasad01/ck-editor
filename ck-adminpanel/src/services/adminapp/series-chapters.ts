import { USER_PREFIX } from '@/utils/constants';
import network from '@/utils/network';

const SERIES = 'series';
const CHAPTER = 'chapter';
const CHAPTER_CONTENT = 'chapter-content';

const list = (qp: any) => {
  return network.get(`${SERIES}/list`, qp);
};

const create = (data: any) => {
  return network.post(`${SERIES}/create`, data);
};

const seriesTree = (qp: any) => {
  return network.get(`${SERIES}/tree`, qp);
};

const chapterBySeriesId = (seriesId: string, qp: any) => {
  return network.get(`${CHAPTER}/series/${seriesId}/chapters`, qp);
};

const insertChapterBySeriesId = (seriesId: string, data: any) => {
  return network.post(`${CHAPTER}/series/${seriesId}/chapters`, data);
};

const insertChapters = (data: any) => {
  return network.post(`${CHAPTER}/chapters`, data);
};

const contentByChapterId = (chapId: string, qp: any) => {
  return network.get(`${CHAPTER_CONTENT}/chapters/${chapId}/content`, qp);
};

const updateContentByChapterId = (chapId: string, data: any) => {
  return network.post(`${CHAPTER_CONTENT}/chapters/${chapId}/content`, data);
};

const uploadImage = (formData: FormData, chapterId?: string) => {
  const qs = chapterId ? `?chapterId=${encodeURIComponent(chapterId)}` : '';
  return network.postMultipart(`upload/images${qs}`, formData);
};

const uploadDoc = (formData: FormData, chapterId?: string) => {
  const qs = chapterId ? `?chapterId=${encodeURIComponent(chapterId)}` : '';
  return network.postMultipart(`upload/docs${qs}`, formData);
};

export default {
  list,
  create,
  seriesTree,
  chapterBySeriesId,
  insertChapterBySeriesId,
  insertChapters,
  contentByChapterId,
  updateContentByChapterId,
  uploadImage,
  uploadDoc,
};
