# For hosts that run a Docker image instead of a Nixpacks build.
FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production VIBE_DATA=/data
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
RUN mkdir -p /data && chown node:node /data
USER node
EXPOSE 4173
CMD ["node", "server.js"]
