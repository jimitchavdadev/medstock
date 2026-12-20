FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL=http://localhost:8102/api
ENV VITE_API_URL=${VITE_API_URL}
RUN npm run build

FROM nginx:1.27-alpine AS runner
COPY --from=builder /app/dist /usr/share/nginx/html
EXPOSE 4102
CMD ["sh", "-c", "sed -i 's/listen  *80;/listen 4102;/' /etc/nginx/conf.d/default.conf && nginx -g 'daemon off;'"]
