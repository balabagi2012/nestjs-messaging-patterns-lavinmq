import { Controller, Logger } from '@nestjs/common';
import {
  Ctx,
  EventPattern,
  MessagePattern,
  Payload,
  RmqContext,
} from '@nestjs/microservices';
import { RetryService } from '../retry/retry.service';

@Controller()
export class EventConsumer {
  private readonly logger = new Logger(EventConsumer.name);

  constructor(private readonly retryService: RetryService) {}

  @EventPattern('user.created.#')
  @MessagePattern('user.created')
  async handleUserCreated(
    @Payload() data: Record<string, unknown>,
    @Ctx() context: RmqContext,
  ) {
    const channel = context.getChannelRef();
    const originalMessage = context.getMessage();
    const pattern = context.getPattern();
    const headers = (originalMessage.properties?.headers ?? {}) as Record<
      string,
      unknown
    >;

    const retryCount = Number(headers['x-retry-count'] ?? 0);

    try {
      this.logger.log(
        `Received message. pattern=${pattern}, retryCount=${retryCount}, payload=${JSON.stringify(data)}`,
      );

      const shouldFail = data['forceFail'] === true;
      if (shouldFail) {
        throw new Error('Simulated failure');
      }

      channel.ack(originalMessage);

      return {
        success: true,
        type: 'user.created',
        retryCount,
      };
    } catch (error) {
      this.logger.warn(
        `Routing failed message. pattern=${pattern}, retryCount=${retryCount}`,
      );
      try {
        if (retryCount < 2) {
          this.logger.warn(`Publishing to retry. nextRetryCount=${retryCount + 1}`);
          await this.retryService.publishToRetry(
            data,
            retryCount + 1,
            headers,
          );
        } else {
          this.logger.error(`Publishing to DLQ. retryCount=${retryCount}`);
          await this.retryService.publishToDlq(data, headers);
        }

        channel.ack(originalMessage);
      } catch (publishError) {
        const publishErr = publishError as Error;
        this.logger.error(
          `Failed to publish retry/DLQ message. error=${publishErr.message}`,
          publishErr.stack,
        );

        channel.nack(originalMessage, false, true);
      }

      return {
        success: false,
        type: 'user.created',
        retryCount,
      };
    }
  } 
}