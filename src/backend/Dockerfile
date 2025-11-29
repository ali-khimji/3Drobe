FROM node:22

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 python3-pip python3-dev \
    build-essential \
    libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev \
    ca-certificates git curl pkg-config \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
RUN npm install -g npm@latest

# Copy only package.json and lockfile first
COPY package.json package-lock.json ./
COPY public ./public


# Clean install & force tfjs-node native build
RUN npm ci --build-from-source=@tensorflow/tfjs-node

# Copy the rest of the application
COPY . .

EXPOSE 3000
CMD ["npm", "run", "start:dev"]
