FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html estilo.css /usr/share/nginx/html/
COPY fontes /usr/share/nginx/html/fontes
COPY img /usr/share/nginx/html/img
COPY js /usr/share/nginx/html/js
COPY vendor /usr/share/nginx/html/vendor
EXPOSE 80
