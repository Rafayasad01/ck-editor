import controller from './role.controller.js';
import schema from './role.swagger.js';

const roleRoutes = (fastify, options, done) => {
  fastify.get('/list', { schema: schema.list }, controller.list);
  fastify.post('/create', { schema: schema.create }, controller.create);
  fastify.post('/update', { schema: schema.update }, controller.update);

  done();
};

export default roleRoutes;
