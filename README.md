# nestjs-messaging-patterns-lavinmq

This repo demonstrates different messaging patterns including event-driven and RPC using NestJS with RabbitMQ-compatible broker.

---

## Overview

This project showcases how to use the official NestJS RabbitMQ transport layer to implement message-driven communication between services.

Basic infra can refer to [this repo](https://github.com/balabagi2012/nestjs-eda-lavinmq-basic-example)

- API service publishes messages via ClientProxy
- Worker service consumes messages via @MessagePattern or @EventPattern
- LavinMQ acts as the message broker
- Uses topic exchange with wildcard routing
- Supports both RPC (request-response) and event-driven messaging
- Includes retry, dead-letter queue (DLQ), and backoff handling

---

## Architecture

Client (HTTP)
↓
API Service (NestJS)
↓
RabbitMQ / LavinMQ (Exchange → Queue)
↓
Worker Service (NestJS Microservice)

---

## Tech Stack

- NestJS
- @nestjs/microservices (RMQ transport)
- LavinMQ (RabbitMQ-compatible)
- Docker
- TypeScript

---

## Setup

### 1. Install dependencies

pnpm install

---

### 2. Start LavinMQ

pnpm docker:mq

Or manually:

docker compose -f docker/docker-compose.yml up -d

Management UI:

http://localhost:15672

Default credentials:

guest / guest

---

### 3. Environment variables

Create .env in project root:

PORT=3000

AMQP_URL=amqp://guest:guest@127.0.0.1:5672
AMQP_MAIN_EXCHANGE=demo.exchange
AMQP_MAIN_EXCHANGE_TYPE=topic

AMQP_RETRY_EXCHANGE=demo.retry.exchange
AMQP_DLX_EXCHANGE=demo.dlx.exchange

AMQP_MAIN_QUEUE=user.created.queue
AMQP_DLQ=user.created.dlq.queue

AMQP_RETRY_5S_QUEUE=user.created.retry.5s.queue
AMQP_RETRY_30S_QUEUE=user.created.retry.30s.queue
---

## Running the app

### Start API

pnpm start:api:dev

### Start Worker

pnpm start:worker:dev

### Start both

pnpm start:all

---

## API Usage

### Endpoint

POST /api/events

---

## Messaging Modes

This project supports two messaging modes:

### 1. Event Mode (emit)

Fire-and-forget messaging. The API does not wait for a response.

#### Example request

curl --location 'http://localhost:3000/api/events' \
--header 'Content-Type: application/json' \
--data '{
  "type": "user.created",
  "mode": "event",
  "data": {
    "userId": "12345",
    "name": "Leo"
  }
}'

#### Behavior

- API returns immediately
- Worker processes asynchronously
- No response is returned from worker

---

### 2. Message Mode (send)

Request-response messaging (RPC-style). The API waits for the worker to process the message.

#### Example request

curl --location 'http://localhost:3000/api/events' \
--header 'Content-Type: application/json' \
--data '{
  "type": "user.created",
  "mode": "message",
  "data": {
    "userId": "12345",
    "name": "Leo"
  }
}'

#### Behavior

- API waits for worker response
- Worker must implement @MessagePattern
- Response is returned to API caller

---

## Retry, DLQ, and Backoff

This project implements a simple reliability pattern on top of NestJS RMQ transport.

### Flow

1. First attempt fails → message is sent to 5-second retry queue  
2. Second attempt fails → message is sent to 30-second retry queue  
3. Third attempt fails → message is sent to dead-letter queue (DLQ)

### Backoff mechanism

Retry queues use queue-level TTL:

- 5 seconds retry queue
- 30 seconds retry queue

When TTL expires, messages are automatically routed back to the main exchange via dead-letter exchange.

### Example (simulate failure)

curl --location 'http://localhost:3000/api/events' \
--header 'Content-Type: application/json' \
--data '{
  "type": "user.created",
  "mode": "message",
  "data": {
    "userId": "12345",
    "name": "Leo",
    "forceFail": true
  }
}'

### Expected behavior

Worker logs:

- First attempt → retryCount=0 → sent to retry (5s)
- Second attempt → retryCount=1 → sent to retry (30s)
- Third attempt → retryCount=2 → sent to DLQ

DLQ queue will contain the final failed message.

---

## Expected Output

### API logs

Message sent. pattern=user.created

### Worker logs

Received message. pattern=user.created, payload=...

---

## Key Concepts Demonstrated

### NestJS Microservice (RabbitMQ Transport)

- ClientProxy.send() for request-response messaging
- ClientProxy.emit() for event-driven messaging
- @MessagePattern() for RPC handling
- @EventPattern() for event handling

### Topic Exchange and Wildcards

- Exchange type: topic
- Routing key = message pattern
- Example:
  user.created
  order.created

### Manual Acknowledgement

channel.ack(originalMessage);

- noAck: false
- Ensures message reliability

### Retry and Dead-Letter Queue

- Controlled retry with backoff (5s, 30s)
- Dead-letter queue for failed messages
- Retry count tracked via message headers

### Message Metadata (Headers)

headers: {
  'x-event-type': 'user.created',
  'x-retry-count': 1
}

---

## Scaling Consumers

Run multiple workers:

pnpm start:worker:dev  
pnpm start:worker:dev  

RabbitMQ will automatically distribute messages using round-robin.

---

## Additional Scenarios

- Add new patterns such as order.created
- Extend retry strategy (exponential backoff)
- Add DLQ consumer for monitoring
- Integrate alerting or logging pipeline

---

## Notes

- This PoC uses NestJS official RabbitMQ transport
- Supports both event-driven and RPC-style messaging
- Demonstrates basic reliability patterns (retry + DLQ + backoff)
- Designed for clarity over production complexity

---

## Future Improvements

- Dynamic retry configuration
- DLQ monitoring dashboard
- Circuit breaker pattern
- Idempotency handling
- OpenTelemetry tracing

---

## Author

Leo Zhang