#!/bin/bash
# start Firecrawl stack (docker: redis, rabbitmq, nuq-postgres; local: playwright-service, api)
docker rm -f fc-redis fc-rmq fc-pg >/dev/null 2>&1
docker run -d --name fc-redis --network host redis:alpine >/dev/null
docker run -d --name fc-rmq --network host rabbitmq:3-management >/dev/null
docker run -d --name fc-pg --network host -e POSTGRES_PASSWORD=postgres nuq-postgres-local >/dev/null
cd ~/bench/src/firecrawl-D2/apps/playwright-service-ts
PORT=3000 ALLOW_LOCAL_WEBHOOKS=TRUE PLAYWRIGHT_BROWSERS_PATH=~/bench/pwlinks MAX_CONCURRENT_PAGES=10 nohup node dist/api.js > ~/bench/runs/D2/pw-service.log 2>&1 &
sleep 20
cd ~/bench/src/firecrawl-D2/apps/api
env REDIS_URL=redis://127.0.0.1:6379 REDIS_RATE_LIMIT_URL=redis://127.0.0.1:6379 PLAYWRIGHT_MICROSERVICE_URL=http://127.0.0.1:3000/scrape POSTGRES_USER=postgres POSTGRES_PASSWORD=postgres POSTGRES_DB=postgres POSTGRES_HOST=127.0.0.1 POSTGRES_PORT=5432 NUQ_RABBITMQ_URL=amqp://127.0.0.1:5672 HOST=0.0.0.0 PORT=3002 WORKER_PORT=3005 ENV=local ALLOW_LOCAL_WEBHOOKS=true NUM_WORKERS_PER_QUEUE=8 CRAWL_CONCURRENT_REQUESTS=10 MAX_CONCURRENT_JOBS=5 BROWSER_POOL_SIZE=5 nohup node dist/src/harness.js --start-docker > ~/bench/runs/D2/api.log 2>&1 &
