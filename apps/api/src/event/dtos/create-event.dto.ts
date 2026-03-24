import { IsEnum, IsNotEmpty, IsObject, IsOptional, IsString, } from 'class-validator';
import { EventMode } from '../types';

export class CreateEventDto {
    @IsString()
    @IsNotEmpty()
    type!: string;

    @IsObject()
    data!: Record<string, unknown>;

    @IsEnum(EventMode)
    @IsOptional()
    mode?: EventMode;
}
