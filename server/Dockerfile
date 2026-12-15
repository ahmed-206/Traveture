FROM node:22-bookworm-slim AS base
WORKDIR /app
COPY package*.json ./

# Development Stage
FROM base As development
RUN npm ci
COPY . .
ENV NODE_ENV=development
EXPOSE 3000
CMD [ "npm", "start" ]

# Production Dependencies
FROM base AS production-dependencies
RUN npm ci --omit=dev


# Production Stage
FROM base AS production
WORKDIR /app
COPY --from=production-dependencies /app/node_modules ./node_modules
COPY . .
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "server.js"]
