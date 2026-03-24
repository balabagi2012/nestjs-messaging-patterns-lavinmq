import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { RetryService } from './retry.service';

const amqpUrl = process.env.AMQP_URL ?? 'amqp://guest:guest@127.0.0.1:5672';
const retryExchange = process.env.AMQP_RETRY_EXCHANGE ?? 'demo.retry.exchange';
const dlxExchange = process.env.AMQP_DLX_EXCHANGE ?? 'demo.dlx.exchange';

@Module({
    imports: [
        ClientsModule.register([
            {
                name: 'RETRY_RMQ_CLIENT',
                transport: Transport.RMQ,
                options: {
                    urls: [amqpUrl],
                    queue: 'demo.retry.publisher.queue',
                    queueOptions: {
                        durable: true,
                    },
                    exchange: retryExchange,
                    // Must match rmq-topology (direct + routing keys on that exchange).
                    exchangeType: 'direct',
                    // Nest ClientRMQ only uses exchange publish for emit when wildcards or fanout;
                    // otherwise emit goes to `queue` and never reaches the retry exchange.
                    wildcards: true,
                    persistent: true,
                    noAck: true,
                },
            },
            {
                name: 'DLQ_RMQ_CLIENT',
                transport: Transport.RMQ,
                options: {
                    urls: [amqpUrl],
                    queue: 'demo.dlq.publisher.queue',
                    queueOptions: {
                        durable: true,
                    },
                    exchange: dlxExchange,
                    exchangeType: 'direct',
                    wildcards: true,
                    persistent: true,
                    noAck: true,
                },
            },
        ]),
    ],
    providers: [RetryService],
    exports: [RetryService],
})
export class RetryModule { }
