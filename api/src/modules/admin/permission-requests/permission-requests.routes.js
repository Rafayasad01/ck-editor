import controller from './permission-requests.controller.js';
import schema from './permission-requests.swagger.js';

const permissionRequestsRoutes = (fastify, options, done) => {
  fastify.post(
    '/permission-requests',
    { schema: schema.create },
    controller.create
  );

  done();
};

export default permissionRequestsRoutes;
