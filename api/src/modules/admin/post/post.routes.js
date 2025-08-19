import controller from './post.controller.js';
import schema from './post.swagger.js';

const postRoutes = (fastify, options, done) => {
  fastify.get('/list', { schema: schema.list }, controller.list);
  fastify.get('/detail', { schema: schema.detail }, controller.detail);
  fastify.post('/create', { schema: schema.create }, controller.create);
  fastify.post('/update', { schema: schema.update }, controller.update);
  fastify.get(
    '/download-file',
    { schema: schema.downloadFile },
    controller.downloadFile
  );

  fastify.post(
    '/image-upload',
    { schema: schema.fileUpload },
    controller.fileUpload
  );

  done();
};

export default postRoutes;
