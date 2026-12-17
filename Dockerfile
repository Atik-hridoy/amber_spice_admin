# Admin app — build with Vite, run with nginx.
# The app falls back to https://api.amberspice.ie/api/v1 when VITE_API_BASE_URL
# is unset, so this image works out of the box.
FROM node:24-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_API_BASE_URL=https://api.amberspice.ie/api/v1
ARG VITE_CUSTOMER_SITE_URL=https://amberspice.ie
ARG VITE_FIREBASE_API_KEY=
ARG VITE_FIREBASE_AUTH_DOMAIN=amber-spice-restaurant.firebaseapp.com
ARG VITE_FIREBASE_PROJECT_ID=amber-spice-restaurant
ARG VITE_FIREBASE_APP_ID=

# Only non-empty args are written; `if` guards return 0 when skipped, so
# `set -e` never aborts the RUN on an empty value.
RUN set -e; { \
    if [ -n "$VITE_API_BASE_URL" ]; then echo "VITE_API_BASE_URL=$VITE_API_BASE_URL"; fi; \
    if [ -n "$VITE_CUSTOMER_SITE_URL" ]; then echo "VITE_CUSTOMER_SITE_URL=$VITE_CUSTOMER_SITE_URL"; fi; \
    if [ -n "$VITE_FIREBASE_API_KEY" ]; then echo "VITE_FIREBASE_API_KEY=$VITE_FIREBASE_API_KEY"; fi; \
    if [ -n "$VITE_FIREBASE_AUTH_DOMAIN" ]; then echo "VITE_FIREBASE_AUTH_DOMAIN=$VITE_FIREBASE_AUTH_DOMAIN"; fi; \
    if [ -n "$VITE_FIREBASE_PROJECT_ID" ]; then echo "VITE_FIREBASE_PROJECT_ID=$VITE_FIREBASE_PROJECT_ID"; fi; \
    if [ -n "$VITE_FIREBASE_APP_ID" ]; then echo "VITE_FIREBASE_APP_ID=$VITE_FIREBASE_APP_ID"; fi; \
  } > .env.production

RUN npm run build

FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
