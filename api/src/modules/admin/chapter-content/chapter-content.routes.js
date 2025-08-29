import controller from './chapter-content.controller.js';
import schema from './chapter-content.swagger.js';

const chapterContentRoutes = (fastify, options, done) => {
  fastify.get(
    '/chapters/:chapterId/content',
    { schema: schema.getOne },
    controller.getOne
  );

  fastify.post(
    '/chapters/:chapterId/content',
    { schema: schema.patch },
    controller.patch
  );

  done();
};

export default chapterContentRoutes;
