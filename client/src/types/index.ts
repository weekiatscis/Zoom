export interface Participant {
  id: string;
  name: string;
  stream?: MediaStream;
  audioEnabled: boolean;
  videoEnabled: boolean;
  isScreenSharing?: boolean;
}

export interface Message {
  id: string;
  sender: string;
  text: string;
  timestamp: number;
}

export interface MeetingInfo {
  meetingId: string;
  participants: Participant[];
}

export interface PeerConnection {
  peer: RTCPeerConnection;
  stream?: MediaStream;
}

export type ViewMode = 'gallery' | 'speaker';
