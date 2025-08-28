import connectDB, { DB_URL } from '@/configs/db/mongodb';
import logger, { errorLogger } from '@/configs/logger';
import env from '@/configs/env';
import createApp from '@/configs/server.config';

const app = createApp();

connectDB()
  .then(() => {
    logger.info(`Running Status : Database connected ${DB_URL} ✅`);
  })
  .catch((err) => {
    errorLogger.error('Database Connection Failed', err);
    process.exit();
  });

const server = app.listen(env.PORT, () => {
  logger.info(`Running Status : Server running on ${env.BASE_URL} 🔗`);
});

process.on('unhandledRejection', (err) => {
  errorLogger.error('Unhandled rejection', err);
  server.close(() => process.exit(1));
});
