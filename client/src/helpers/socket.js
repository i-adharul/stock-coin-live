import { io } from "socket.io-client";

// The one Socket.IO connection. Pages connect when they open and disconnect when they close,
// so the server poller stops when nobody is watching.
const socket = io(import.meta.env.VITE_API_URL, { autoConnect: false });

export default socket;
