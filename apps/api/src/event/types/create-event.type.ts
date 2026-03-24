export enum EventMode {
    EVENT = 'event',
    MESSAGE = 'message',
}

export interface CreateEventParamType {
    mode?: EventMode;
    type: string;
    data: Record<string, unknown>;
}
