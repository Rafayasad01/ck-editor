import controller from './series.controller.js';
import schema from './series.swagger.js';

const seriesRoutes = (fastify, options, done) => {
  fastify.get('/list', { schema: schema.list }, controller.list);
  fastify.post('/create', { schema: schema.create }, controller.create);
  fastify.get('/tree', { schema: schema.treeNoParam }, controller.tree);

  done();
};

export default seriesRoutes;
