export interface Participant {
  userId: string;
  userName: string;
  socketId: string;
  audioEnabled: boolean;
  videoEnabled: boolean;
  isScreenSharing?: boolean;
}

export interface Meeting {
  meetingId: string;
  participants: Map<string, Participant>;
  createdAt: Date;
}

export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  timestamp: number;
}
