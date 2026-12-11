FROM mcr.microsoft.com/devcontainers/javascript-node:5-26-trixie

RUN apt-get update && export DEBIAN_FRONTEND=noninteractive \
    && apt-get -y install --no-install-recommends chromium

# Unit test only
ENV CHROME_BIN=/usr/bin/chromium
