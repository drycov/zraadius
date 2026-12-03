FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN apt-get update && apt-get install -y --no-install-recommends freeradius-utils && rm -rf /var/lib/apt/lists/*
RUN pip install --no-cache-dir -r requirements.txt && useradd -u 10001 -m app
COPY . .
# Wire setup wizard routes without a full main.py rewrite in the image build.
RUN python -c "from pathlib import Path;p=Path('main.py');t=p.read_text();m='return {\"status\":\"ready\"}\n';i='return {\"status\":\"ready\"}\n\nfrom setup_api import mount as mount_setup\nmount_setup(app, auth, db, require_schema)\n';\nassert m in t and 'mount_setup' not in t;p.write_text(t.replace(m,i,1))"
USER app
EXPOSE 8080
CMD ["uvicorn","main:app","--host","0.0.0.0","--port","8080"]
