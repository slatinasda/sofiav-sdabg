FROM node:24 AS build

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm ci

RUN npx playwright install --with-deps chromium

COPY . .

ARG SITE_URL
RUN npm run build

FROM nginx:stable-alpine AS runtime

RUN mkdir -p /var/cache/nginx/youtube-feed /var/cache/nginx/media \
    && chown -R nginx:nginx /var/cache/nginx

COPY nginx/default.conf /etc/nginx/conf.d/default.conf
COPY --from=build /usr/src/app/dist/sofiav-sdabg/browser /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
