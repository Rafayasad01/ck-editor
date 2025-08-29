import controller from '../chapter/chapter.controller.js';
import swagger from '../chapter/chapter.swagger.js';

const chaptersRoutes = (fastify, options, done) => {
  // List chapters for a series (paginated)
  fastify.get(
    '/series/:seriesId/chapters',
    { schema: swagger.list },
    controller.listBySeries
  );

  // Create under explicit seriesId param
  fastify.post(
    '/series/:seriesId/chapters',
    { schema: swagger.createBySeriesId },
    controller.create
  );

  // Create with body.series_id (no param)
  fastify.post('/chapters', { schema: swagger.create }, controller.create);

  done();
};

export default chaptersRoutes;
