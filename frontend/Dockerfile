# syntax=docker/dockerfile:1
ARG NODE_IMAGE=node:24-alpine
ARG STATIC_SERVER_IMAGE=ghcr.io/nginx/nginx-unprivileged:stable-alpine

FROM ${NODE_IMAGE} AS dependencies
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

FROM dependencies AS build
COPY . .
# Vite substitutes these PUBLIC values at build time. Never pass secrets here.
ARG VITE_API_URL
ARG VITE_APP_NAME=HRMSS
ARG VITE_APP_VERSION=9.5.0
ARG VITE_MENU_API_ENABLED=false
ENV VITE_API_URL=${VITE_API_URL} \
    VITE_APP_NAME=${VITE_APP_NAME} \
    VITE_APP_VERSION=${VITE_APP_VERSION} \
    VITE_MENU_API_ENABLED=${VITE_MENU_API_ENABLED}
RUN node -e "const u = new URL(process.env.VITE_API_URL); if (!['https:', 'http:'].includes(u.protocol) || u.username || u.password) throw new Error('VITE_API_URL must be a public HTTP(S) API URL without credentials');"
RUN npm run build

FROM ${STATIC_SERVER_IMAGE} AS runtime
COPY --chown=101:101 docker/nginx.conf /etc/nginx/nginx.conf
COPY --from=build --chown=101:101 /app/dist/ /usr/share/nginx/html/
USER 101:101
EXPOSE 8080
STOPSIGNAL SIGQUIT
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -q -T 3 -O /dev/null http://127.0.0.1:8080/healthz || exit 1
# Static file server only: no project reverse proxy or TLS termination.
# Bypass image templating scripts so /etc can stay read-only.
ENTRYPOINT ["nginx"]
CMD ["-g", "daemon off;"]
