import { Module } from '@nestjs/common';
import { EventConsumer } from './event/event.consumer';
import { RetryModule } from './retry/retry.module';

@Module({
  imports: [RetryModule],
  controllers: [EventConsumer],
  providers: [],
})
export class AppModule { }
