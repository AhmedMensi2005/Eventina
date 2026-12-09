
FROM node:22-alpine

WORKDIR /app

COPY package*.json ./

# Install Linux-compatible dependencies inside Docker
RUN npm ci --fetch-retries=5 --fetch-timeout=600000

COPY . .

ARG NEXT_PUBLIC_API_URL
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL
ARG BACKEND_URL
ENV BACKEND_URL=$BACKEND_URL

RUN npm run build

EXPOSE 3000

CMD ["npm", "start", "--", "--hostname", "0.0.0.0"]
