import React from "react";
import { useMemo } from "react";
import {io} from "socket.io-client"

const SocketContext = React.createContext(null);

export const useSocket = () =>{
  return React.useContext(SocketContext)
};

export const SocketProvider = (props) =>{
    const socket = useMemo(() => {
        const host = window.location.hostname;
        return io(`http://${host}:4000`, {
            transports: ['websocket'],
        });
    }, []);

    return(
        <SocketContext.Provider value={{socket}} >
            {props.children}
        </SocketContext.Provider>
    )
}