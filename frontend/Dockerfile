# syntax=docker/dockerfile:1

# ---- Stage 1: build (Node, so fica DENTRO do container -- nunca no host) ----
FROM node:22-alpine AS builder

WORKDIR /build

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# VITE_API_BASE_URL fica vazio de proposito: o frontend fala com '/api' relativo,
# e o Caddy (proxy) e quem resolve isso para o container da API. Nunca aponte
# para um host/porta fixo aqui -- quebraria em producao atras de outro dominio.
RUN npm run build

# ---- Stage 2: runtime (serve os estaticos, nada de Node na imagem final) ----
FROM caddy:2-alpine AS runtime

COPY --from=builder /build/dist /srv
COPY Caddyfile /etc/caddy/Caddyfile

EXPOSE 80

CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]
