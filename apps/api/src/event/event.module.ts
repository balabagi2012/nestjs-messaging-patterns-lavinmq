import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { EventController } from './event.controller';
import { EventService } from './event.service';

@Module({
    imports: [
        ClientsModule.registerAsync([
            {
                name: 'RMQ_SERVICE',
                imports: [ConfigModule],
                inject: [ConfigService],
                useFactory: (configService: ConfigService) => ({
                    transport: Transport.RMQ,
                    options: {
                        urls: [
                            configService.get<string>('AMQP_URL', 'amqp://guest:guest@localhost:5672')
                        ],
                        queue: configService.get<string>('AMQP_QUEUE', 'demo.queue'),
                        queueOptions: {
                            durable: true,
                        },
                        exchange:
                            configService.get<string>('AMQP_EXCHANGE', 'demo.exchange'),
                        exchangeType:
                            configService.get<string>('AMQP_EXCHANGE_TYPE', 'topic'),
                        wildcards: true,
                        persistent: true,
                    },
                }),
            },
        ]),
    ],
    controllers: [EventController],
    providers: [EventService],
})
export class EventModule { }
