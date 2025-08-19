console.clear();
import * as crypto from 'node:crypto';
import fastify from 'fastify';
import fastifyPlugin from 'fastify-plugin';
import fastifyCors from '@fastify/cors';
import fastifyEnv from '@fastify/env';
import fastifyMultipart from '@fastify/multipart';
import fastifyFormbody from '@fastify/formbody';
import fastifySwagger from '@fastify/swagger';
import fastifySwaggerUi from '@fastify/swagger-ui';
import fastifyStatic from '@fastify/static';

import envConfig from '#configs/env.config';
import JWTConfig from '#configs/jwt.config';
import multipartConfig from '#configs/multipart.config';
import loggerConfig from '#configs/logger.config';

import loggerPlugin from '#plugins/logger.plugin';
import fastifyJWT from '#plugins/jwt.plugin';

import routes from '#src/routes';
import HTTP_STATUS from '#utils/http-status';
import { swaggerConfig, swaggerUIConfig } from '#configs/swagger.config';
import path from 'node:path';

process.env.TZ = 'UTC';

function ajvFilePlugin(ajv) {
  return ajv.addKeyword({
    keyword: 'isFile',
    compile: (_schema, parent) => {
      parent.type = 'file';
      delete parent.isFile;
      return () => true;
    },
  });
}
const server = fastify({
  logger: false,
  genReqId: () => crypto.randomUUID(),
  ajv: {
    plugins: [ajvFilePlugin],
    customOptions: {
      keywords: ['collectionFormat'],
    },
  },
});

await server.register(fastifyStatic, {
  root: path.resolve('public'),
  prefix: '/public/', // optional: default '/'
});

await server.register(fastifyEnv, envConfig());
await server.register(fastifyCors, {
  origin: '*',
});
await server.register(fastifyFormbody);
await server.register(fastifyMultipart, multipartConfig());
await server.register(loggerPlugin, loggerConfig());
await server.register(fastifySwagger, swaggerConfig());
await server.register(fastifySwaggerUi, swaggerUIConfig());
await server.register(fastifyJWT, JWTConfig(server.config));

await server.register(routes, { prefix: server.config.BASEPATH });

await server.register(
  fastifyPlugin((instance) => {
    instance.addHook('onRequest', async (req) => {
      req.config = instance.config;
    });
  })
);

server.get('/', async (req, res) => {
  return res.send({
    statusCode: HTTP_STATUS.OK,
    message: 'server is running',
  });
});

// console.log(server.printRoutes());

// Start server
const start = async () => {
  try {
    await server.listen({ host: server.config.HOST, port: server.config.PORT });
    const host =
      server.config.HOST === '0.0.0.0' ? 'localhost' : server.config.HOST;
    console.log(`server is listening at http://${host}:${server.config.PORT}`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

start();
