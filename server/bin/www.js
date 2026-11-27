const http = require("http");
const { Server } = require("socket.io");
const app = require("../app");
const poller = require("../poller");

const port = process.env.PORT || 3002;

// Socket.IO shares the HTTP server with Express (official "Express" setup).
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

poller.watch(io);

server.listen(port, () => {
  console.log(`App listening on port ${port}`);
});
