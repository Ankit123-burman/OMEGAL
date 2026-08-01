import React, { useMemo, useEffect, useState, useCallback } from "react";

const PeerContext = React.createContext(null);

export const usePeer = () => React.useContext(PeerContext);

export const PeerProvider = (props) => {

    const [remoteStream, setRemoteStream] = useState(null);

    const peer = useMemo(() => new RTCPeerConnection({
        iceServers: [
            {
                urls: [
                    "stun:stun.l.google.com:19302",
                    "stun:global.stun.twilio.com:3478",
                ]
            }
        ]
    }), []);

    const createOffer = async () => {
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        return offer;
    };

    const createAnswer = async (offer) => {
        await peer.setRemoteDescription(offer);
        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);
        return answer;
    };

    const setRemoteAnswer = async (ans) => {
        await peer.setRemoteDescription(ans);
    };

    const sendRemoteStream = (stream) => {
        if (!stream || !peer) return null;

        stream.getTracks().forEach((track) => {
            const alreadyAdded = peer.getSenders().some((sender) => sender.track?.id === track.id);
            if (!alreadyAdded) {
                peer.addTrack(track, stream);
            }
        });

        return stream;
    };

    const handelTrackEvent = useCallback((ev) => {
        const streams = ev.streams;
        setRemoteStream(streams[0])
    }, [])

    const onIceCandidate = useCallback((ev) => {
        if (ev.candidate) {
            // you need a way to know who the remote peer is at this point —
            // see note below about lifting remoteEmailId out of Room.jsx
            window.dispatchEvent(new CustomEvent('ice-candidate', { detail: ev.candidate }));
        }
    }, []);

    useEffect(() => {
        peer.addEventListener('icecandidate', onIceCandidate);
        return () => peer.removeEventListener('icecandidate', onIceCandidate);
    }, [peer, onIceCandidate]);

    useEffect(() => {
        peer.addEventListener('track', handelTrackEvent);

        return () => {
            peer.removeEventListener('track', handelTrackEvent);
        };
    }, [peer, handelTrackEvent]);

    return (
        <PeerContext.Provider value={{ peer, remoteStream, createOffer, createAnswer, setRemoteAnswer, sendRemoteStream }}>
            {props.children}
        </PeerContext.Provider>
    );
};