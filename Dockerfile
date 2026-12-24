FROM nginxinc/nginx-unprivileged:1.27-alpine

COPY --chown=101:0 nginx.conf /etc/nginx/conf.d/default.conf
COPY --chown=101:0 web/ /usr/share/nginx/html/

EXPOSE 8080
