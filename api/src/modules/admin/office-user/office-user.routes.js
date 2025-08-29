import controller from './office-user.controller.js';
import schema from './office-user.swagger.js';

const officeUserRoutes = (fastify, options, done) => {
  fastify.post('/login', { schema: schema.login }, controller.login);
  fastify.post('/register', { schema: schema.register }, controller.register);
  fastify.get('/list', { schema: schema.list }, controller.list);
  done();
};

export default officeUserRoutes;
