import controller from './profile-activity.controller.js';
import schema from './profile-activity.swagger.js';

const profileActivitiesRoutes = (fastify, options, done) => {
  fastify.get('/list', { schema: schema.list }, controller.list);
  // fastify.post('/create', { schema: schema.create }, controller.create);
  // fastify.post('/update', { schema: schema.update }, controller.update);

  done();
};

export default profileActivitiesRoutes;
