# Live server runbook (Oracle Cloud Always Free)

Everything runs on one server with Docker. Caddy answers on ports 80 and 443 and gets the HTTPS certificate; nothing else is reachable from the internet except SSH.

## 1. Create the server

Oracle console → Compute → Instances → Create:

- Image **Ubuntu 24.04**, shape **VM.Standard.A1.Flex** (Ampere, "Always Free-eligible"), **1 OCPU and 6 GB**. Oracle may take back servers that look idle (CPU, network and memory all under 20%), so a smaller one is safer than the full allowance.
- Boot volume 50 GB, public IPv4 address, SSH public key from the laptop.
- Networking → the subnet's security list → add ingress rules for TCP **80** and **443** from `0.0.0.0/0`.

## 2. Free address

Sign in at https://www.duckdns.org, pick a name and enter the server's public IP.

## 3. Install (on the server)

```bash
sudo apt-get update && sudo apt-get install -y git docker.io docker-compose-v2 docker-buildx
sudo usermod -aG docker ubuntu      # then log out and in again
git clone https://github.com/avichal-builds/streamhub.git && cd streamhub
bash infra/scripts/server-env.sh your-name.duckdns.org
bash infra/scripts/deploy.sh
```

If the site does not open, check the security list first, then `sudo iptables -L FORWARD -n --line-numbers`: Oracle's Ubuntu image has its own REJECT rules, and Docker's must come before them.

## 4. Copy the catalogue (on the laptop, once, right after step 3)

Saves a day or more of YouTube quota. It replaces the server's catalogue and no accounts.

```bash
docker exec streamhub-postgres-1 sh -c 'pg_dump -U $POSTGRES_USER -d $POSTGRES_DB -Fc -a -t youtube_songs -t youtube_channel_syncs -t show_episodes -t show_syncs' > /tmp/catalogue.dump
scp /tmp/catalogue.dump ubuntu@SERVER_IP:
```

```bash
# on the server
docker stop streamhub-api-1
docker exec streamhub-postgres-1 sh -c 'psql -U $POSTGRES_USER -d $POSTGRES_DB -c "truncate youtube_songs, youtube_channel_syncs, show_episodes, show_syncs"'
docker exec -i streamhub-postgres-1 sh -c 'pg_restore -U $POSTGRES_USER -d $POSTGRES_DB -a --single-transaction' < ~/catalogue.dump
docker exec streamhub-postgres-1 sh -c 'psql -U $POSTGRES_USER -d $POSTGRES_DB -c "refresh materialized view search_terms"'
docker start streamhub-api-1 && rm ~/catalogue.dump
```

The laptop and the server share one YouTube quota. Once the server is live, leave `YOUTUBE_API_KEY` empty in the laptop's `.env`, except when working on YouTube features. Do not make a second Google project for more quota: YouTube's terms forbid it.

## Update

```bash
cd ~/streamhub && git pull && bash infra/scripts/deploy.sh
```

## Backups

The `backup` container saves accounts, likes, playlists and history to `~/streamhub/backups` every day and keeps 14 copies. Copy them to the laptop with `bash infra/scripts/pull-backups.sh ubuntu@SERVER_IP`.

Restore on a new server, after step 3 and before anyone signs up:

```bash
docker stop streamhub-api-1
docker exec -i streamhub-postgres-1 sh -c 'pg_restore -U $POSTGRES_USER -d $POSTGRES_DB --clean --if-exists --no-owner' < streamhub-DATE.dump
docker start streamhub-api-1
```

The catalogue is not in the backup; repeat step 4 or let the API fetch it again.
