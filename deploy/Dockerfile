FROM nginx:stable-alpine
RUN apk add --no-cache openssl certbot
COPY deploy/default.conf /etc/nginx/conf.d/default.conf
COPY deploy/start.sh /start.sh
COPY dist/site/ /srv/
ENTRYPOINT ["sh","/start.sh"]
