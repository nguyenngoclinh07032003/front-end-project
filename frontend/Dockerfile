# ==============================================================================
# Stage 1: Build stage (Node.js)
# ==============================================================================
FROM node:22-alpine AS builder

WORKDIR /app

# Optimize build cache: copy npm configuration and lockfiles first
COPY .npmrc package.json package-lock.json ./
RUN npm ci --legacy-peer-deps

# Copy application source code
COPY . .

# Build argument for API Base URL (injected statically into Vite bundle)
ARG VITE_API_URL=https://quanly.viethapremium.site
ENV VITE_API_URL=$VITE_API_URL

# Compile TypeScript and bundle production assets with Vite
RUN npm run build

# ==============================================================================
# Stage 2: Runtime stage (Nginx Unprivileged - Non-Root)
# ==============================================================================
FROM nginxinc/nginx-unprivileged:alpine-slim AS runner

# Copy compiled static assets from builder stage
COPY --from=builder --chown=nginx:nginx /app/dist /usr/share/nginx/html

# Copy custom Nginx configuration
COPY --chown=nginx:nginx docker/nginx.conf /etc/nginx/conf.d/default.conf

# Expose unprivileged HTTP port
EXPOSE 8080

# Built-in healthcheck
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/health || exit 1

# Run Nginx in foreground
CMD ["nginx", "-g", "daemon off;"]
