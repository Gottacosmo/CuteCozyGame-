FROM python:3.11-slim

WORKDIR /app
COPY . /app

ENV HOST=0.0.0.0
ENV PORT=8123
ENV NO_OPEN_BROWSER=1

EXPOSE 8123

CMD ["python3", "server.py"]
