import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
// import { Request, Response } from 'express'; // Not currently used
import { AppModule } from './app.module';
import { HttpExceptionFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const _logger = new Logger('Bootstrap');

  // CommonJS modules - use require for proper interop
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { json, urlencoded } = require('body-parser');
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const compression = require('compression');
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const cookieParser = require('cookie-parser');
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const helmet = require('helmet');

  const app = await NestFactory.create(AppModule, {
    bodyParser: false, // Disable default body parser to handle multipart
    logger: ['error', 'warn', 'log', 'debug'], // Enable all log levels
  });
  const configService = app.get(ConfigService);

  // Configure body parser
  app.use(json({ limit: '10mb' })); // Limit payload size
  app.use(urlencoded({ extended: true, limit: '10mb' }));

  // Security middleware - Production hardened
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", 'data:', 'https:'],
        },
      },
      crossOriginEmbedderPolicy: false, // Allow embedding
      hsts: {
        maxAge: 31536000, // 1 year
        includeSubDomains: true,
        preload: true,
      },
    }),
  );
  app.use(compression());
  app.use(cookieParser());

  // CORS Configuration
  const allowedOrigins =
    configService.get<string>('CORS_ORIGIN') || `http://localhost:${configService.get('WEB_PORT') || 5000}`;
  const corsOrigins = allowedOrigins.split(',').map((origin) => origin.trim());

  app.enableCors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl, etc.)
      if (!origin) return callback(null, true);

      if (corsOrigins.includes(origin) || corsOrigins.includes('*')) {
        callback(null, true);
      } else {
        callback(new Error(`Origin ${origin} not allowed by CORS`));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  // Global pipes
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  // Global exception filter
  app.useGlobalFilters(new HttpExceptionFilter());

  // API prefix
  app.setGlobalPrefix('api/v1');

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle('StaffFlow API')
    .setDescription('Public demo API for staff records, travel documents, contracts, and reporting.')
    .setVersion('1.0.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  // Start server
  const port = configService.get('PORT') || configService.get('API_PORT') || 5001;
  await app.listen(port);

  console.log(`🚀 API running on: http://localhost:${port}/api/v1`);
  console.log(`📚 Documentation: http://localhost:${port}/api/docs`);
}

bootstrap();
