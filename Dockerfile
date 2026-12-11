FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
# The Bengali neural TTS routes require this runtime dependency.
RUN npm install --no-save --omit=dev node-edge-tts@1.2.12 \
    && node -e "require('node-edge-tts')"
COPY elevenlabs-tts-server.js ./elevenlabs-tts-server.js
EXPOSE 8080
CMD ["node", "elevenlabs-tts-server.js"]
