FROM python:3.12-slim

# Install Node.js and npm for MCP tools
RUN apt-get update && apt-get install -y \
    curl \
    && curl -fsSL https://deb.nodesource.com/setup_18.x | bash - \
    && apt-get install -y nodejs \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY src/requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY src/ .
COPY server_data/ ./server_data/
COPY gunicorn.sh gunicorn.conf.py ./

# Convert Windows line endings to Unix and set permissions
RUN sed -i 's/\r$//' gunicorn.sh && chmod +x gunicorn.sh

EXPOSE 8000

CMD ["bash", "./gunicorn.sh"]