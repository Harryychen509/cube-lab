# Node.js 22.24.0 on Debian trixie, pinned to the multi-platform index.
ARG NODE_REPOSITORY=public.ecr.aws/docker/library/node
FROM ${NODE_REPOSITORY}@sha256:797b650165d4bcb42a5b09cf1322cd75269a46d9aa4c7dcfae4442f30b0380ea
LABEL cube.lab.release="1.3.0"
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && node -e "require('sqlite3')" && npm cache clean --force
COPY server.js launch.js index.html database.html demo.sqlite ./
COPY model/cubes/*.yml ./model/cubes/
ENV LAB_CONTAINER=1
USER node
EXPOSE 4107
CMD ["node", "server.js"]
