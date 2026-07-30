import { useEffect } from 'react'
import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useSocket } from '../provider/Socket'

const Homepage = () => {
    const { socket } = useSocket();
    const navigate = useNavigate();

    const [email, setEmail] = React.useState('');
    const [roomId, setRoomId] = React.useState('');

    console.log(roomId);

    const handleRoomJoined = (payload) => {
        const { roomId } = payload || {};
        if (roomId) {
            navigate(`/room/${roomId}`)
            console.log('joined room:', roomId);
        } else {
            console.warn('handleRoomJoined received invalid payload', payload);
        }
    }

    useEffect(() => {
        if (!socket) return;
        socket.on('join-room', handleRoomJoined)
        return () => {
            socket.off('join-room', handleRoomJoined)

        }
    }, [socket])

    const handleRoomjoin = () => {
        console.log("clicked");
        
        if (!socket) {
            console.warn('socket is not connected yet')
            return
        }
        socket.emit("join-room", { emailId: email, roomId })
    }

    return (
        <div className='homepage' >
            <div className='input__container'>
                <input type="email" placeholder='Enter your email' value={email} onChange={(e) => setEmail(e.target.value)} />
                <input type="text" placeholder='Enter your room code' value={roomId} onChange={(e) => setRoomId(e.target.value)} />
                <button onClick={handleRoomjoin}>
                    Join Room
                </button>
            </div>

        </div>
    )
}

export default Homepage