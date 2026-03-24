import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ClientProxy, RmqRecordBuilder } from '@nestjs/microservices';
import { lastValueFrom } from 'rxjs';

@Injectable()
export class RetryService implements OnModuleInit {
  private readonly logger = new Logger(RetryService.name);

  constructor(
    @Inject('RETRY_RMQ_CLIENT')
    private readonly retryClient: ClientProxy,
    @Inject('DLQ_RMQ_CLIENT')
    private readonly dlqClient: ClientProxy,
  ) {}

  async onModuleInit() {
    await Promise.all([
      this.retryClient.connect(),
      this.dlqClient.connect(),
    ]);
  }

  async publishToRetry(
    content: Record<string, unknown>,
    retryCount: number,
    headers: Record<string, unknown>,
  ): Promise<void> {
    const routingKey =
      retryCount === 1 ? 'user.created.retry.5s' : 'user.created.retry.30s';

    const record = new RmqRecordBuilder(content)
      .setOptions({
        persistent: true,
        contentType: 'application/json',
        headers: {
          ...headers,
          'x-retry-count': retryCount.toString(),
        },
      })
      .build();

    await lastValueFrom(this.retryClient.emit(routingKey, record));

    this.logger.warn(
      `Published to retry queue. routingKey=${routingKey}, retryCount=${retryCount}`,
    );
  }

  async publishToDlq(
    content: Record<string, unknown>,
    headers: Record<string, unknown>,
  ): Promise<void> {
    const routingKey = 'user.created.dlq';

    const record = new RmqRecordBuilder(content)
      .setOptions({
        persistent: true,
        contentType: 'application/json',
        headers: {
          ...headers,
          'x-final-status': 'dead-lettered',
        },
      })
      .build();

    await lastValueFrom(this.dlqClient.emit(routingKey, record));

    this.logger.error(`Published to DLQ. routingKey=${routingKey}`);
  }
}