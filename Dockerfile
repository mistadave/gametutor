# The portal as one image: the built app and the web server.
# The backend address and public key are not part of the build, they are given at start:
#   docker run -p 8080:8080 -e SUPABASE_URL=... -e SUPABASE_PUBLISHABLE_KEY=... gametutor
# PRIVACY_CONTACT="..." is optional: the contact shown in the privacy notice.

FROM node:26-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY angular.json tsconfig.json tsconfig.app.json tsconfig.spec.json ./
COPY src ./src
COPY public ./public
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.30-alpine
# The image substitutes the environment variables into the template when the container starts.
COPY deploy/nginx/default.conf.template /etc/nginx/templates/
# Empty unless given at start. An unset variable would stay in the template and stop nginx.
ENV PRIVACY_CONTACT=""
COPY --from=build /app/dist/gametutor/ /usr/share/nginx/html/
