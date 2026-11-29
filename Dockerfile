FROM node:20-slim
WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev
COPY dist ./dist
ENTRYPOINT ["node", "dist/index.js"]
