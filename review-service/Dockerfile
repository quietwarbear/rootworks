FROM node:24-bookworm-slim
WORKDIR /srv
COPY package*.json ./
RUN npm ci --omit=dev
COPY *.js ./
ENV NODE_ENV=production
CMD ["npm", "start"]
