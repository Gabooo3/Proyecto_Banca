# Etapa 1: compilar el sitio estatico con Vite
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# La URL de la API queda fija dentro del JavaScript al compilar
ARG VITE_API_URL=http://localhost:8080/api
ARG VITE_MOSTRAR_DEMO=true
ENV VITE_API_URL=$VITE_API_URL VITE_MOSTRAR_DEMO=$VITE_MOSTRAR_DEMO
RUN npm run build

# Etapa 2: servir los archivos con Nginx
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
