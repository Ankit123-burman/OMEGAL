import React, { useCallback, useEffect, useState, useRef } from 'react'
import { useSocket } from '../provider/Socket'
import { usePeer } from '../provider/Peer'


function Room() {
    const { socket } = useSocket();
    const [myStream, setMyStream] = useState(null);
    // remote stream is provided by usePeer
    const localVideoRef = useRef(null);
    const remoteVideoRef = useRef(null);
    const isGettingMediaRef = useRef(false);

    const [remoteEmailId, setRemoteEmailId] = useState(null)

    const { peer, remoteStream, createOffer, createAnswer, setRemoteAnswer, sendRemoteStream } = usePeer();

    const remoteEmailIdRef = useRef(null);
    useEffect(() => { remoteEmailIdRef.current = remoteEmailId; }, [remoteEmailId]);

    const handelNewUserJoined = useCallback(async (data) => {
        console.log('loged in');
        const { emailId } = data || {};
        console.log('new user', emailId);
        const offer = await createOffer();
        socket.emit('call-user', { emailId, offer })
        setRemoteEmailId(emailId)
    }, [createOffer, socket]
    )

    const handelIncommingCall = useCallback(async (data) => {
        const { from, offer } = data
        console.log('incomming call from ', from, offer);
        const ans = await createAnswer(offer);
        socket.emit('call-accepted', { emailId: from, ans })
        setRemoteEmailId(from)

    }, [createAnswer, socket])

    const handelCallAccepted = useCallback(async (data) => {
        const { ans } = data || {};
        if (!ans) return;
        await setRemoteAnswer(ans)
        console.log('call accepted', ans);
    }, [setRemoteAnswer])

    useEffect(() => {
        if (!socket) return;

        socket.on('user-join', handelNewUserJoined);
        socket.on('incomming-call', handelIncommingCall);
        socket.on('call-accepted', handelCallAccepted);
        console.log("user-join listener registered", handelNewUserJoined);

        return () => {
            socket.off('user-join', handelNewUserJoined);
            socket.off('incomming-call', handelIncommingCall)
            socket.off('call-accepted', handelCallAccepted);
        };
    }, [socket]);

    // const negotiation = useCallback(() => {
    //     const localOffer = peer?.localDescription;
    //     socket.emit('call-user', { emailId: remoteEmailId, offer: localOffer })
    // }, [peer, remoteEmailId, socket])

    // useEffect(() => {
    //     if (!peer) return;
    //     peer.addEventListener('negotiationneeded', negotiation);
    //     return () => {
    //         peer.removeEventListener('negotiationneeded', negotiation);
    //     }
    // }, [peer, negotiation])

    const getUserMediaStream = useCallback(async () => {
        if (isGettingMediaRef.current) return;
        if (myStream) return myStream;
        isGettingMediaRef.current = true;
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
            setMyStream(stream);
            sendRemoteStream(stream);
            return stream;
        } catch (err) {
            console.error('getUserMedia error', err);
            // try to stop any local tracks we control and retry once
            if (myStream) {
                myStream.getTracks().forEach(t => t.stop());
            }
            if (err?.name === 'NotReadableError' || (err?.message && err.message.includes('Device in use'))) {
                try {
                    await new Promise(r => setTimeout(r, 500));
                    const retry = await navigator.mediaDevices.getUserMedia({ audio: true, video: true });
                    setMyStream(retry);
                    sendRemoteStream(retry);
                    return retry;
                } catch (err2) {
                    console.error('retry getUserMedia failed', err2);
                    alert('Camera or microphone is in use by another application or tab. Close other apps or browser tabs and try again.');
                }
            }
        } finally {
            isGettingMediaRef.current = false;
        }
    }, [myStream, sendRemoteStream])

    useEffect(() => {
        if (!myStream) getUserMediaStream();
    }, [getUserMediaStream, myStream])

    // attach local stream to local video element
    useEffect(() => {
        if (localVideoRef.current && myStream) {
            localVideoRef.current.srcObject = myStream;
        }
    }, [myStream])

    // remote track handling is done inside the Peer provider

    useEffect(() => {
        if (remoteVideoRef.current && remoteStream) {
            remoteVideoRef.current.srcObject = remoteStream;
        }
    }, [remoteStream])


    useEffect(() => {
        if (!peer) return;
        const handleIce = (ev) => {
            if (ev.candidate && remoteEmailId) {
                socket.emit('ice-candidate', { emailId: remoteEmailId, candidate: ev.candidate });
            }
        };
        peer.addEventListener('icecandidate', handleIce);
        return () => peer.removeEventListener('icecandidate', handleIce);
    }, [peer, remoteEmailId, socket]);

    useEffect(() => {
        if (!socket) return;
        const handleRemoteIce = async ({ candidate }) => {
            try { await peer.addIceCandidate(candidate); }
            catch (e) { console.error('addIceCandidate failed', e); }
        };
        socket.on('ice-candidate', handleRemoteIce);
        return () => socket.off('ice-candidate', handleRemoteIce);
    }, [socket, peer]);

    return (
        <div className='room-page'>
            <h1>Room page</h1>
            <h4>you are connected to {remoteEmailId}</h4>
            <button onClick={() => myStream ? sendRemoteStream(myStream) : getUserMediaStream()} >{myStream ? 'Send my video' : 'Enable camera'}</button>
            <div>
                <video ref={localVideoRef} autoPlay muted playsInline style={{ width: 320, height: 240 }} />
                <video ref={remoteVideoRef} autoPlay playsInline style={{ width: 320, height: 240 }} />
            </div>
        </div>
    );
}

export default Room;