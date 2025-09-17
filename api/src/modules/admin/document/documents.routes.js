import controller from './documents.controller.js';
import swagger from './documents.swagger.js';

const documentsRoutes = (fastify) => {
  fastify.get('/list', { schema: swagger.list }, controller.list);
  fastify.post(
    '/:chapterId/export',
    { schema: swagger.export },
    controller.exportChapter
  );
};

export default documentsRoutes;
