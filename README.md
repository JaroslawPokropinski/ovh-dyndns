# ovh-dyndns

A lightweight Dynamic DNS updater for OVH DNS records. Runs as a Docker container and periodically checks your public IP address, automatically updating configured OVH DNS records when it changes.

## How It Works

1. The application fetches your current public IP address.
2. If the IP has changed since the last check, it updates all configured OVH DNS records via the OVH API.
3. The check runs every 5 minutes.

## Prerequisites

- [Docker](https://docs.docker.com/get-docker/) and [Docker Compose](https://docs.docker.com/compose/install/)
- An [OVH](https://www.ovhcloud.com/) account with API credentials

## OVH API Credentials

You need three credentials from OVH:

| Credential     | Description                       |
| -------------- | --------------------------------- |
| `APP_KEY`      | Application key from OVH API      |
| `APP_SECRET`   | Application secret from OVH API   |
| `CONSUMER_KEY` | Consumer key (authorizes the app) |

To obtain them, visit the [OVH API token creation page](https://api.ovh.com/createToken/) and grant `GET` and `PUT` permissions on `/domain/zone/*/record`.

## Configuration

### Environment Variables

Set these in `compose.yml` under the `environment` section:

| Variable       | Required | Description            |
| -------------- | -------- | ---------------------- |
| `APP_KEY`      | Yes      | OVH application key    |
| `APP_SECRET`   | Yes      | OVH application secret |
| `CONSUMER_KEY` | Yes      | OVH consumer key       |

### DNS Records

Edit `config/config.yml` (or the default `config.yml` which is copied on first run) to define which DNS records to update:

```yaml
records:
  example.com:
    type: A
  mail.example.com:
    type: A
```

Each key under `records` is the **subdomain** (zone) to update, and `type` is the DNS record type (typically `A` for IPv4 or `AAAA` for IPv6).

The file is mounted as a Docker volume (`./config/:/config`), so changes take effect without rebuilding the container.

## Usage

### Build and Run

```bash
docker compose up -d --build
```
