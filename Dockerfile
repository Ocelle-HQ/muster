FROM gcr.io/distroless/nodejs22-debian12@sha256:afa48e2ae1100924bfb069244f4ef70c0f9c061654c669da6b7faa7881c1ec7f
ARG VERSION
ARG REVISION
ARG NPM_INTEGRITY
LABEL org.opencontainers.image.source="https://github.com/Ocelle-HQ/muster" \
      org.opencontainers.image.version=$VERSION \
      org.opencontainers.image.revision=$REVISION \
      io.ocelle.muster.npm-integrity=$NPM_INTEGRITY
WORKDIR /app
COPY app/ /app/
USER 65532:65532
ENTRYPOINT ["/nodejs/bin/node", "/app/dist/cli/index.js"]
