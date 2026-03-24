import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy, RmqRecordBuilder } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { CreateEventParamType, EventMode } from './types';

@Injectable()
export class EventService {
    private readonly logger = new Logger(EventService.name);

    constructor(
        @Inject('RMQ_SERVICE')
        private readonly rmqClient: ClientProxy,
    ) { }

    async publishEvent(params: CreateEventParamType) {
        const record = new RmqRecordBuilder(params.data)
            .setOptions({
                headers: {
                    'x-event-type': params.type,
                    'x-version': '1.0.0',
                },
                persistent: true,
            })
            .build();
        this.logger.log(`Event sent. pattern=${params.type}, mode=${params.mode}`);
        if (params.mode === EventMode.MESSAGE) {
            const response = await firstValueFrom(
                this.rmqClient.send(params.type, record),
            );
            return {
                success: true,
                mode: 'message',
                response,
            };
        } else {
            await firstValueFrom(this.rmqClient.emit(params.type, record));
            return {
                success: true,
                mode: 'event',
            };
        }
    }
}
