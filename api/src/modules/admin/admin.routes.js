import officeUserRoutes from './office-user/office-user.routes.js';
import postRoutes from './post/post.routes.js';
import roleRoutes from './role/role.routes.js';
import profileActivitiesRoutes from './profile-activity/profile-activity.routes.js';
import permissionRequestRoutes from './permission-requests/permission-requests.routes.js';
import seriesRoutes from './series/series.routes.js';
import chapterRoutes from './chapter/chapter.routes.js';
import chapterContentRoutes from './chapter-content/chapter-content.routes.js';
import uploadRoutes from './uploads/uploads.routes.js';
import documentRoutes from './document/documents.routes.js';

const adminRoutes = (fastify, options, done) => {
  fastify.register(officeUserRoutes, { prefix: '/office-user' });
  fastify.register(postRoutes, { prefix: '/post' });
  fastify.register(roleRoutes, { prefix: '/role' });
  fastify.register(profileActivitiesRoutes, { prefix: '/profile-activity' });
  fastify.register(permissionRequestRoutes, { prefix: '/permission-requests' });
  fastify.register(seriesRoutes, { prefix: '/series' });
  fastify.register(chapterRoutes, { prefix: '/chapter' });
  fastify.register(chapterContentRoutes, { prefix: '/chapter-content' });
  fastify.register(documentRoutes, { prefix: '/document' });
  fastify.register(uploadRoutes, { prefix: '/upload' });

  done();
};

export default adminRoutes;
