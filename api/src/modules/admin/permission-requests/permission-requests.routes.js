import controller from './permission-requests.controller.js';
import schema from './permission-requests.swagger.js';

const permissionRequestsRoutes = (fastify, options, done) => {
  fastify.get('/permissions-lov', { schema: schema.list }, controller.list);
  fastify.post(
    '/send-permission',
    { schema: schema.create },
    controller.create
  );
  fastify.post(
    '/permission-resolve',
    { schema: schema.permissionResolve },
    controller.permissionResolve
  );
  fastify.get(
    '/permission-requests-list',
    { schema: schema.permissionRequestList },
    controller.permissionRequestList
  );
  fastify.post(
    '/permission-revoke/:permissionId',
    { schema: schema.permissionRevoke },
    controller.permissionRevoke
  );

  done();
};

export default permissionRequestsRoutes;
