FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
COPY elevenlabs-tts-server.js ./elevenlabs-tts-server.js
EXPOSE 8080
CMD ["node", "elevenlabs-tts-server.js"]
