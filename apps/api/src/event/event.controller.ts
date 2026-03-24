import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { EventService } from './event.service';
import { CreateEventDto } from './dtos';

@Controller('events')
export class EventController {
    constructor(private readonly eventService: EventService) { }

    @Post()
    @HttpCode(HttpStatus.ACCEPTED)
    async create(@Body() dto: CreateEventDto) {
        return this.eventService.publishEvent(dto);
    }
}
