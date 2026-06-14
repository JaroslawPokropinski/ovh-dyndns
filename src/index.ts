import { createOvh, getIp, readConfig, updateRecord } from './helpers';
import { logger } from './logger';

async function updateRecords() {
  const client = await createOvh();
  const config = await readConfig();

  const { didUpdate, newIp, oldIp } = await getIp();

  if (!didUpdate) return;

  for (const record of config) {
    await updateRecord(client, record, newIp)
      .then(() => logger.log(`Update record ${record.name} from ${oldIp} to ${newIp} done`))
      .catch((err) => logger.error(`Update record ${record.name} failed with ${err.message ?? err}`));
  }
}

async function main() {
  logger.log('ovh-dyndns started');

  const fiveMin = 1000 * 60 * 5;

  const runUpdate = () => {
    updateRecords().catch(logger.error);
  };
  const inter = setInterval(() => runUpdate(), fiveMin);
  runUpdate();

  process.on('SIGINT', () => {
    clearInterval(inter);
  });
}

main().catch(logger.error);
