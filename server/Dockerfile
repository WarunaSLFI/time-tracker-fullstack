FROM node:22-alpine

WORKDIR /app

# Install only production dependencies first (better layer caching)
COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY db ./db
COPY scripts ./scripts

ENV NODE_ENV=production
EXPOSE 3010

# Don't run as root inside the container
USER node

CMD ["node", "src/server.js"]
