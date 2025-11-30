import { Server, Socket } from 'socket.io';
import { Meeting, Participant, ChatMessage } from '../types/index.js';

// Store active meetings
const meetings = new Map<string, Meeting>();

export function setupSocketHandlers(io: Server) {
  io.on('connection', (socket: Socket) => {
    console.log(`User connected: ${socket.id}`);

    // Join meeting
    socket.on('join-meeting', (data: {
      meetingId: string;
      userId: string;
      userName: string;
      audioEnabled: boolean;
      videoEnabled: boolean;
    }) => {
      const { meetingId, userId, userName, audioEnabled, videoEnabled } = data;

      console.log(`User ${userName} joining meeting ${meetingId}`);

      // Create meeting if it doesn't exist
      if (!meetings.has(meetingId)) {
        meetings.set(meetingId, {
          meetingId,
          participants: new Map(),
          createdAt: new Date()
        });
      }

      const meeting = meetings.get(meetingId)!;

      // Add participant to meeting
      const participant: Participant = {
        userId,
        userName,
        socketId: socket.id,
        audioEnabled,
        videoEnabled
      };

      meeting.participants.set(userId, participant);

      // Join socket room
      socket.join(meetingId);

      // Send existing participants to new user
      const existingParticipants = Array.from(meeting.participants.values())
        .filter(p => p.userId !== userId);

      socket.emit('existing-participants', existingParticipants);

      // Notify other participants about new user
      socket.to(meetingId).emit('user-joined', {
        userId,
        userName,
        audioEnabled,
        videoEnabled
      });

      console.log(`Meeting ${meetingId} now has ${meeting.participants.size} participants`);
    });

    // WebRTC signaling - offer
    socket.on('offer', (data: { to: string; offer: RTCSessionDescriptionInit }) => {
      console.log(`Sending offer from ${socket.id} to ${data.to}`);
      io.to(data.to).emit('offer', {
        from: socket.id,
        offer: data.offer
      });
    });

    // WebRTC signaling - answer
    socket.on('answer', (data: { to: string; answer: RTCSessionDescriptionInit }) => {
      console.log(`Sending answer from ${socket.id} to ${data.to}`);
      io.to(data.to).emit('answer', {
        from: socket.id,
        answer: data.answer
      });
    });

    // WebRTC signaling - ICE candidate
    socket.on('ice-candidate', (data: { to: string; candidate: RTCIceCandidateInit }) => {
      io.to(data.to).emit('ice-candidate', {
        from: socket.id,
        candidate: data.candidate
      });
    });

    // Media state changed
    socket.on('media-state-changed', (data: { audioEnabled?: boolean; videoEnabled?: boolean }) => {
      // Find which meeting this socket is in
      let meetingId: string | null = null;
      let userId: string | null = null;

      meetings.forEach((meeting, mId) => {
        meeting.participants.forEach((participant, uId) => {
          if (participant.socketId === socket.id) {
            meetingId = mId;
            userId = uId;
          }
        });
      });

      if (meetingId && userId) {
        const meeting = meetings.get(meetingId)!;
        const participant = meeting.participants.get(userId)!;

        if (data.audioEnabled !== undefined) {
          participant.audioEnabled = data.audioEnabled;
        }
        if (data.videoEnabled !== undefined) {
          participant.videoEnabled = data.videoEnabled;
        }

        // Broadcast to other participants in the meeting
        socket.to(meetingId).emit('media-state-changed', {
          userId,
          audioEnabled: data.audioEnabled,
          videoEnabled: data.videoEnabled
        });
      }
    });

    // Screen share started
    socket.on('screen-share-started', () => {
      let meetingId: string | null = null;
      let userId: string | null = null;

      meetings.forEach((meeting, mId) => {
        meeting.participants.forEach((participant, uId) => {
          if (participant.socketId === socket.id) {
            meetingId = mId;
            userId = uId;
            participant.isScreenSharing = true;
          }
        });
      });

      if (meetingId && userId) {
        socket.to(meetingId).emit('media-state-changed', {
          userId,
          isScreenSharing: true
        });
      }
    });

    // Screen share stopped
    socket.on('screen-share-stopped', () => {
      let meetingId: string | null = null;
      let userId: string | null = null;

      meetings.forEach((meeting, mId) => {
        meeting.participants.forEach((participant, uId) => {
          if (participant.socketId === socket.id) {
            meetingId = mId;
            userId = uId;
            participant.isScreenSharing = false;
          }
        });
      });

      if (meetingId && userId) {
        socket.to(meetingId).emit('media-state-changed', {
          userId,
          isScreenSharing: false
        });
      }
    });

    // Chat message
    socket.on('chat-message', (message: ChatMessage) => {
      // Find which meeting this socket is in
      let meetingId: string | null = null;

      meetings.forEach((meeting, mId) => {
        meeting.participants.forEach((participant) => {
          if (participant.socketId === socket.id) {
            meetingId = mId;
          }
        });
      });

      if (meetingId) {
        // Broadcast to all participants in the meeting (including sender)
        socket.to(meetingId).emit('chat-message', message);
      }
    });

    // Disconnect
    socket.on('disconnect', () => {
      console.log(`User disconnected: ${socket.id}`);

      // Find and remove user from meetings
      meetings.forEach((meeting, meetingId) => {
        let disconnectedUserId: string | null = null;

        meeting.participants.forEach((participant, userId) => {
          if (participant.socketId === socket.id) {
            disconnectedUserId = userId;
          }
        });

        if (disconnectedUserId) {
          meeting.participants.delete(disconnectedUserId);

          // Notify other participants
          socket.to(meetingId).emit('user-disconnected', {
            userId: disconnectedUserId
          });

          console.log(`User ${disconnectedUserId} left meeting ${meetingId}`);

          // Clean up empty meetings
          if (meeting.participants.size === 0) {
            meetings.delete(meetingId);
            console.log(`Meeting ${meetingId} deleted (no participants)`);
          }
        }
      });
    });
  });
}
