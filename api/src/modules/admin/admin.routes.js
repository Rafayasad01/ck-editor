import officeUserRoutes from './office-user/office-user.routes.js';
import postRoutes from './post/post.routes.js';
import roleRoutes from './role/role.routes.js';
import profileActivitiesRoutes from './profile-activity/profile-activity.routes.js';

const adminRoutes = (fastify, options, done) => {
  fastify.register(officeUserRoutes, { prefix: '/office-user' });
  fastify.register(postRoutes, { prefix: '/post' });
  fastify.register(roleRoutes, { prefix: '/role' });
  fastify.register(profileActivitiesRoutes, { prefix: '/profile-activity' });

  done();
};

export default adminRoutes;
