FROM node:22-alpine

WORKDIR /app

COPY package*.json ./

RUN npm ci --omit=dev

COPY app.js ./
COPY public ./public

ARG APP_VERSION=1.0.0

ENV APP_VERSION=${APP_VERSION}
ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

USER node

CMD ["node", "app.js"]