import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Logger } from 'nestjs-pino';
import { AppModule } from './app.module.js';
import { loadEnvFile } from './config/env.js';
import { configureApp } from './configure-app.js';

loadEnvFile();
const app = await NestFactory.create<NestExpressApplication>(AppModule, { bufferLogs: true });
const env = configureApp(app);
await app.listen(env.API_PORT, env.API_HOST);
app.get(Logger).log(`API ready on http://${env.API_HOST}:${env.API_PORT}/api/v1/health`);
