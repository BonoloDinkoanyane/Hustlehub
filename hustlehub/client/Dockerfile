# nginx serves the built SPA and reverse-proxies /api/* to the api
# service by its Compose service name, so the API is never exposed outside the container
# network, only this client is

FROM node:24-alpine AS build
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10.15.1 --activate
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build

FROM nginx:1.28-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 8080

# Docker, Inc., n.d. Multi-stage builds. [online] 
# Available at: <https://docs.docker.com/build/building/multi-stage/> 
# [Accessed 9 November 2026]
