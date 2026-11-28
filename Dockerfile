FROM node:24-alpine

WORKDIR /app

# Спочатку лише маніфести — шар із залежностями кешується,
# поки package*.json не змінюються
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src
COPY openapi.yaml ./

ENV NODE_ENV=production
EXPOSE 8080

# Не запускаємо процес від root
USER node

CMD ["node", "src/server.js"]
