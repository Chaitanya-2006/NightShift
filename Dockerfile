FROM nginx:alpine
COPY index.html styles.css app.js engine.js knowledge.js translations.js logo.svg /usr/share/nginx/html/
