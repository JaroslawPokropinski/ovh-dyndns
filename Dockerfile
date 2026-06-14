FROM node

WORKDIR /usr/src/app
COPY package*.json ./

RUN npm ci
RUN npm i -g ts-node

COPY . .

CMD [ "ts-node", "src/index.ts" ]