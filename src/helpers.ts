import fs from 'fs/promises';
import os from 'os';
import path from 'path';
import yaml from 'js-yaml';
import ovh from 'ovh';
import { Credentials, Config, OvhRecord } from './types';
import { logger } from './logger';

function isCredentials(obj: unknown): obj is Credentials {
  return typeof obj === 'object' && obj != null && 'appKey' in obj && 'appSecret' in obj && 'consumerKey' in obj;
}

function isConfig(obj: unknown): obj is Config {
  return typeof obj === 'object' && obj != null && 'records' in obj;
}

export async function createOvh() {
  const config = {
    appKey: process.env.APP_KEY,
    appSecret: process.env.APP_SECRET,
    consumerKey: process.env.CONSUMER_KEY,
  };

  if (!config.appKey || !config.appSecret || !config.consumerKey) {
    throw new Error('Ovh credentials must be set');
  }

  return ovh(config);
}

export async function readConfig(): Promise<OvhRecord[]> {
  // copy config if it does not exist
  await fs.access('/config', fs.constants.F_OK).catch(async () => {
    await fs.mkdir('/config')
  })


  await fs.access('/config/config.yml', fs.constants.F_OK).catch(async () => {
    await fs.copyFile('config.yml', '/config/config.yml')
  })

  const config = yaml.load(await fs.readFile('/config/config.yml', 'utf8'));

  if (!isConfig(config)) {
    throw new Error('Could not parse config');
  }

  return Object.entries(config.records).map(([key, value]) => ({ name: key, ...value }));
}

async function fetchFromEither(srcs: string[]) {
  for (const src of srcs) {
    try {
      return await (await fetch(src)).text();
    } catch (error) {
      // ignore
    }
  }
  throw new Error();
}

async function retryAfter<T>(promise: () => Promise<T>, timeout = 10000, maxTimeout = 5000 * 60) {
  for (let time = 0; time < maxTimeout; time += timeout) {
    try {
      return await promise();
    } catch (error) {
      await new Promise((resolve) => setTimeout(resolve, timeout));
    }
  }
  return await promise();
}

export async function getIp() {
  // get the new ip
  const ipV4Providers = ['https://api.ipify.org/', 'https://v4.ident.me'];
  const newIp = await retryAfter(() => fetchFromEither(ipV4Providers)).catch(() => {
    throw new Error('Failed to fetch ip');
  });

  // get old ip from the tmp file
  const tmpFilePath = path.join(os.tmpdir(), 'ovh_dyndns_ip.tmp');
  const oldIp = await fs.readFile(tmpFilePath, 'utf8').catch((err) => {
    logger.warn(err);
    return null;
  });

  const didUpdate = newIp != oldIp;

  // update tmp file with new ip if it changed
  if (didUpdate) {
    await fs.writeFile(tmpFilePath, newIp, { encoding: 'utf8' });
  }

  return { didUpdate, oldIp, newIp };
}

export async function updateRecord(client, record: OvhRecord, ip: string) {
  const zoneName = record.name.match(/[^.]+\.[a-z]+$/i)?.[0] ?? ''
  const subDomain = record.name.replace(/[^.]+\.[a-z]+$/i, '').replace(/\.$/, '')

  const recordsResults = await client.requestPromised(
    'GET',
    `/domain/zone/${zoneName}/record?fieldType=${record.type}&subDomain=${subDomain}`
  );
  const recordId = recordsResults[0];

  await client.requestPromised('PUT', `/domain/zone/${zoneName}/record/${recordId}`, { target: ip, ttl: 60, subDomain });

  await client.requestPromised('POST', `/domain/zone/${zoneName}/refresh`);
}
