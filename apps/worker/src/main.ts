import 'dotenv/config';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';
import { setupRmqTopology } from './common/rmq/rmq-topology';

async function bootstrap() {
  const logger = new Logger('WorkerBootstrap');

  await setupRmqTopology();

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.RMQ,
      options: {
        urls: [process.env.AMQP_URL ?? 'amqp://guest:guest@127.0.0.1:5672'],
        queue: process.env.AMQP_MAIN_QUEUE ?? 'user.created.queue',
        queueOptions: {
          durable: true,
        },
        exchange: process.env.AMQP_MAIN_EXCHANGE ?? 'demo.exchange',
        exchangeType: process.env.AMQP_MAIN_EXCHANGE_TYPE ?? 'topic',
        noAck: false,
        prefetchCount: 1,
        wildcards: true,
      },
    },
  );

  await app.listen();
  logger.log('Worker microservice is listening for RMQ messages');
}

bootstrap();