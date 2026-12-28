FROM docker.io/library/node:22-bookworm
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY server.js launch.js index.html demo.sqlite ./
COPY model/cubes/*.yml ./model/cubes/
ENV LAB_CONTAINER=1
USER node
EXPOSE 4107
CMD ["node", "server.js"]
