# ---------- Stage 1: install ALL dependencies (needed to compile TypeScript) ----------
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

# ---------- Stage 2: compile TypeScript -> dist/ ----------
FROM deps AS build
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---------- Stage 3: install ONLY production dependencies ----------
FROM node:22-alpine AS prod-deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# ---------- Stage 4: the small final image ----------
FROM node:22-alpine AS runner
ENV NODE_ENV=production
WORKDIR /app

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
# Casbin reads casbin/model.conf relative to the working directory (process.cwd())
COPY casbin ./casbin

# Do not run as root inside the container
USER node

EXPOSE 3000
CMD ["node", "dist/server.js"]
