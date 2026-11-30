FROM node:24-bookworm-slim AS dependencias
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --no-audit --no-fund

FROM dependencias AS api
COPY tsconfig.base.json ./
COPY apps/api apps/api
RUN npm run build --workspace @precifica/api
CMD ["node", "apps/api/dist/main.js"]

FROM dependencias AS compilar-web
COPY tsconfig.base.json ./
COPY apps/web apps/web
ARG VITE_API_URL=/api
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build --workspace @precifica/web

FROM nginx:stable-alpine AS web
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=compilar-web /app/apps/web/dist /usr/share/nginx/html
