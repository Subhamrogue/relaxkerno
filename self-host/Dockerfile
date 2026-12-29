FROM eclipse-temurin:21-jdk-jammy

RUN apt-get update && apt-get install -y --no-install-recommends \
    python3 python3-pip g++ gcc nodejs wget ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY backend/requirements.txt ./backend/requirements.txt
RUN pip3 install --no-cache-dir -r backend/requirements.txt

RUN mkdir -p /app/libs \
 && wget -q -O /app/libs/gson-2.11.0.jar https://repo1.maven.org/maven2/com/google/code/gson/gson/2.11.0/gson-2.11.0.jar \
 && wget -q -O /app/libs/commons-lang3-3.17.0.jar https://repo1.maven.org/maven2/org/apache/commons/commons-lang3/3.17.0/commons-lang3-3.17.0.jar \
 && wget -q -O /app/libs/junit-platform-console-standalone-1.11.3.jar https://repo1.maven.org/maven2/org/junit/platform/junit-platform-console-standalone/1.11.3/junit-platform-console-standalone-1.11.3.jar \
 && wget -q -O /app/libs/google-java-format-1.24.0-all-deps.jar https://github.com/google/google-java-format/releases/download/v1.24.0/google-java-format-1.24.0-all-deps.jar

COPY backend/server.py ./backend/server.py

ENV JAVAFORGE_LIBS_DIR=/app/libs
ENV JAVAFORGE_MAX_HEAP=512m
ENV PORT=8000

EXPOSE 8000
CMD ["python3", "-m", "uvicorn", "backend.server:app", "--host", "0.0.0.0", "--port", "8000"]
