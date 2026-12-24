FROM nginxinc/nginx-unprivileged:1.27-alpine

COPY --chown=101:0 nginx.conf /etc/nginx/conf.d/default.conf
COPY --chown=101:0 web/ /usr/share/nginx/html/
COPY --chown=101:0 jokes.json /usr/share/nginx/html/jokes.json

EXPOSE 8080
