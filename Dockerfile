# 1. Programmcode verschleiert zusammenbauen
FROM node:22-alpine AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# 2. Server ohne Zusatzpakete; lesbare Programmquellen werden nicht ausgeliefert
FROM node:22-alpine
WORKDIR /app
COPY --from=build /src/stickstudio/dist ./stickstudio/dist
COPY server ./server
COPY site ./site
COPY legal ./legal
COPY stickstudio/css ./stickstudio/css
COPY stickstudio/fonts ./stickstudio/fonts
COPY stickstudio/index.html ./stickstudio/
# FräsStudio (geschützt unter /fraesstudio/, ohne Tests)
COPY fraesstudio ./fraesstudio
RUN rm -rf ./fraesstudio/tests
# nur was der Server braucht: Formatcode (Export), Daten (Schriften), pdf.js; Programm-Quelltexte bleiben im Build
COPY stickstudio/js/geometry.js stickstudio/js/dst.js stickstudio/js/dst_io.js stickstudio/js/formats.js stickstudio/js/fonts.js stickstudio/js/garment_assets.js ./stickstudio/js/
COPY stickstudio/js/stickfonts ./stickstudio/js/stickfonts
COPY stickstudio/js/vendor ./stickstudio/js/vendor
RUN mkdir -p /data && chown node:node /data
USER node
ENV PORT=8080 DATA_DIR=/data NODE_ENV=production
EXPOSE 8080
VOLUME ["/data"]
CMD ["node", "--no-warnings", "server/server.js"]
