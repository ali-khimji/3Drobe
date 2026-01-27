FROM node:22

# Install system dependencies including curl for healthcheck
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 python3-pip python3-dev \
    build-essential \
    libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev \
    ca-certificates git curl pkg-config \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Upgrade npm to latest
RUN npm install -g npm@latest

# Copy only package.json and lockfile first for better caching
COPY package.json package-lock.json ./

# Install dependencies
RUN npm ci --build-from-source=@tensorflow/tfjs-node

# Copy the rest of the application
COPY . .

# Build the application (if using TypeScript)
RUN npm run build || true

EXPOSE 3000

# Use node directly instead of npm for better signal handling
CMD ["npm", "run", "start:dev"]
