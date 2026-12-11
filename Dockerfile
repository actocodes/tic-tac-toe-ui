# syntax=docker/dockerfile:1.10
FROM node:22-alpine AS base
RUN npm install --global pnpm@10.27.0
WORKDIR /app

FROM base AS dependencies
COPY package.json .npmrc ./
RUN --mount=type=secret,id=npm_token,env=NODE_AUTH_TOKEN,required=true \
    pnpm install --no-frozen-lockfile

FROM dependencies AS development
COPY . .
EXPOSE 8000
CMD ["pnpm", "run", "dev"]

FROM dependencies AS build
COPY . .
# @todo Set the public Faro receiver URL when building production static assets.
ARG NEXT_PUBLIC_FARO_URL
ENV NEXT_PUBLIC_FARO_URL=$NEXT_PUBLIC_FARO_URL
# @todo Set the public backend URL before building static assets.
ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
# @todo Commit a pnpm lockfile and use frozen installs for reproducible image builds.
RUN pnpm run build && pnpm prune --prod

FROM node:22-alpine AS runtime
WORKDIR /app
RUN npm install --global pnpm@10.27.0
ENV NODE_ENV=production \
    ENVIRONMENT=production
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/out ./out
EXPOSE 8000
CMD ["pnpm", "run", "start"]
