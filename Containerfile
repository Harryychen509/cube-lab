FROM docker.io/library/node:22.24.0-trixie
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && node -e "require('sqlite3')" && npm cache clean --force
COPY server.js launch.js index.html demo.sqlite ./
COPY model/cubes/*.yml ./model/cubes/
ENV LAB_CONTAINER=1
USER node
EXPOSE 4107
CMD ["node", "server.js"]
