function redisConfig() {
  return {
    host: process.env.REDIS_CLIENT_HOST,
    port: process.env.REDIS_CLIENT_PORT,
  };
}

export default redisConfig;
