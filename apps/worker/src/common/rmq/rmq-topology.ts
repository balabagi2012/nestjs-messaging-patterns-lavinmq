import { connect } from 'amqplib';

export async function setupRmqTopology() {
  const amqpUrl = process.env.AMQP_URL ?? 'amqp://guest:guest@127.0.0.1:5672';

  const mainExchange = process.env.AMQP_MAIN_EXCHANGE ?? 'demo.exchange';
  const retryExchange =
    process.env.AMQP_RETRY_EXCHANGE ?? 'demo.retry.exchange';
  const dlxExchange = process.env.AMQP_DLX_EXCHANGE ?? 'demo.dlx.exchange';

  const mainQueue = process.env.AMQP_MAIN_QUEUE ?? 'user.created.queue';
  const dlq = process.env.AMQP_DLQ ?? 'user.created.dlq.queue';

  const retry5sQueue =
    process.env.AMQP_RETRY_5S_QUEUE ?? 'user.created.retry.5s.queue';
  const retry30sQueue =
    process.env.AMQP_RETRY_30S_QUEUE ?? 'user.created.retry.30s.queue';

  const connection = await connect(amqpUrl);
  const channel = await connection.createChannel();

  await channel.assertExchange(mainExchange, 'topic', { durable: true });
  await channel.assertExchange(retryExchange, 'direct', { durable: true });
  await channel.assertExchange(dlxExchange, 'direct', { durable: true });

  await channel.assertQueue(mainQueue, {
    durable: true,
  });

  await channel.assertQueue(retry5sQueue, {
    durable: true,
    arguments: {
      'x-message-ttl': 5000,
      'x-dead-letter-exchange': mainExchange,
      'x-dead-letter-routing-key': 'user.created',
    },
  });

  await channel.assertQueue(retry30sQueue, {
    durable: true,
    arguments: {
      'x-message-ttl': 30000,
      'x-dead-letter-exchange': mainExchange,
      'x-dead-letter-routing-key': 'user.created',
    },
  });

  await channel.assertQueue(dlq, {
    durable: true,
  });

  await channel.bindQueue(mainQueue, mainExchange, 'user.created');
  await channel.bindQueue(retry5sQueue, retryExchange, 'user.created.retry.5s');
  await channel.bindQueue(
    retry30sQueue,
    retryExchange,
    'user.created.retry.30s',
  );
  await channel.bindQueue(dlq, dlxExchange, 'user.created.dlq');

  await channel.close();
  await connection.close();
}
