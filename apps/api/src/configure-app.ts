import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { Logger } from 'nestjs-pino';
import { onlyThroughWebsite } from './common/website-proxy.js';
import { ENV, type Env } from './config/env.js';

/** HTTP setup shared by the real server and the tests. */
export function configureApp(app: NestExpressApplication): Env {
  const env = app.get<Env>(ENV);
  app.useLogger(app.get(Logger));
  if (env.TRUST_PROXY) app.set('trust proxy', env.TRUST_PROXY);
  if (env.PROXY_SECRET) app.use(onlyThroughWebsite(env.PROXY_SECRET));
  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({ origin: env.WEB_ORIGINS, credentials: true });
  app.setGlobalPrefix('api/v1');
  app.enableShutdownHooks();

  if (env.NODE_ENV !== 'production') {
    const config = new DocumentBuilder().setTitle('StreamHub API').setVersion('1').build();
    SwaggerModule.setup('api/docs', app, () => SwaggerModule.createDocument(app, config));
  }
  return env;
}
