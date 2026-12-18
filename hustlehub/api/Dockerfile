# pins the exact pnpm version this project was built with,
# the TLS cert is generated at build time so the image is self-contained and needs no certs/ volume mount; it's a
# fresh self-signed cert every build

FROM node:24-alpine

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10.15.1 --activate
RUN apk add --no-cache openssl

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile --prod

COPY . .

RUN mkdir -p certs && \
    openssl req -x509 -newkey rsa:2048 -keyout certs/server.key -out certs/server.cert \
      -days 365 -nodes -subj "/CN=localhost"

EXPOSE 3000

CMD ["node", "server.js"]

# Docker, Inc., n.d. Node.js Docker image best practices. [online] 
# Available at: <https://docs.docker.com/language/nodejs/build-images/> 
# [Accessed 9 November 2026]
