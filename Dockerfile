# Production image: one container that runs the API and serves the React app.
# Used for deployment (e.g. Railway). For local Docker, see docker-compose.yml.

# Stage 1: build the React client
FROM node:22-alpine AS client
WORKDIR /client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
# The API is on the same server, under /api
ENV VITE_API_URL=/api
RUN npm run build

# Stage 2: the server
FROM node:22-alpine
WORKDIR /app
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/src ./src
COPY server/db ./db
COPY server/scripts ./scripts
COPY --from=client /client/dist ./public

ENV NODE_ENV=production \
    API_PREFIX=/api \
    STATIC_DIR=/app/public

USER node
EXPOSE 3010

# Create tables on first start (never deletes data), then start the server
CMD ["sh", "-c", "node scripts/db-setup.js && node src/server.js"]
