FROM node:20-alpine

WORKDIR /app

# 先复制 package 文件，利用 Docker 缓存层
COPY package.json ./
RUN npm install --production

# 复制项目文件
COPY server.js ./
COPY index.html ./
COPY public/ ./public/

# 暴露端口
EXPOSE 3000

CMD ["node", "server.js"]
