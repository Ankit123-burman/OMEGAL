const express = require('express');
const bodyParser = require('body-parser');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const socketHttpServer = http.createServer();
const io = new Server(socketHttpServer, {
    cors: {
        origin: '*'
    }
});

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

const emailToSocketMapping = new Map();
const socketToEmailMapping = new Map();

io.on("connection",(socket)=>{
    console.log("new connection");
    
    socket.on("join-room",(data)=>{
        const {roomId , emailId} = data;
        console.log('user',emailId,"joined room",roomId);
        emailToSocketMapping.set(emailId, socket.id);
        socketToEmailMapping.set(socket.id, emailId);
        socket.join(roomId);
        socket.emit('join-room',{roomId});
        socket.broadcast.to(roomId).emit("user-join",{emailId})
     })

     socket.on("call-user",(data)=>{
        const {emailId,offer} = data;
        const fromEmail = socketToEmailMapping.get(socket.id);
        console.log('call user',emailId);
        const socketId = emailToSocketMapping.get(emailId);
        if (socketId) {
            socket.to(socketId).emit("call-user", {from: fromEmail, offer});
        }
    });

    socket.on('call-accepted',data =>{
        const {emailId , ans} =data;
        const socketid = socketToEmailMapping.get(emailId);
        socket.to(socketId).emit('call-accepted',{ans})
    })

});

app.listen(3000, '0.0.0.0', () => {
  console.log('Server is running on port 3000');
});

socketHttpServer.listen(4000, '0.0.0.0', () => {
  console.log('Socket server is running on port 4000');
});