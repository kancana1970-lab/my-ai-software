FROM python:3.11-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

# Aliyun Mirror သို့ ပြောင်းခြင်း (Debian အသစ်နှင့် အဟောင်း နှစ်မျိုးလုံးအတွက်)
RUN if [ -f /etc/apt/sources.list.d/debian.sources ]; then \
        sed -i 's/deb.debian.org/mirrors.aliyun.com/g' /etc/apt/sources.list.d/debian.sources; \
    fi && \
    if [ -f /etc/apt/sources.list ]; then \
        sed -i 's/deb.debian.org/mirrors.aliyun.com/g' /etc/apt/sources.list; \
    fi

# System Dependencies သွင်းခြင်း
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# pip အတွက် Aliyun Mirror သတ်မှတ်ခြင်း
RUN pip config set global.index-url https://mirrors.aliyun.com/pypi/simple/

# requirements.txt ကို အရင် Copy ကူးမယ်
COPY requirements.txt .

# Python Packages သွင်းမယ်
RUN pip install --no-cache-dir -r requirements.txt

# ကျန်တဲ့ ကုဒ်တွေ Copy ကူးမယ်
COPY ./app /app/app

EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]