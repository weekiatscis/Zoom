import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useMeetingStore } from '../store/useMeetingStore';
import socketService from '../services/socket';
import webrtcService from '../services/webrtc';
import VideoGrid from '../components/VideoGrid';
import MeetingControls from '../components/MeetingControls';
import Chat from '../components/Chat';
import ParticipantsList from '../components/ParticipantsList';
import { Participant } from '../types';
import './MeetingRoom.css';

export default function MeetingRoom() {
  const { meetingId } = useParams<{ meetingId: string }>();
  const navigate = useNavigate();
  const {
    userName,
    userId,
    setUserId,
    setIsInMeeting,
    addParticipant,
    removeParticipant,
    updateParticipant,
    isAudioEnabled,
    isVideoEnabled,
    isChatOpen,
    isParticipantsOpen,
    reset
  } = useMeetingStore();

  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map());
  const [isConnecting, setIsConnecting] = useState(true);
  const localVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!userName || !meetingId) {
      navigate('/');
      return;
    }

    initializeMeeting();

    return () => {
      cleanup();
    };
  }, []);

  const initializeMeeting = async () => {
    try {
      // Connect to socket server
      const socket = socketService.connect();
      const newUserId = socket.id || `user-${Date.now()}`;
      setUserId(newUserId);

      // Get local media stream with fallback
      let stream: MediaStream | null = null;
      let audioEnabled = isAudioEnabled;
      let videoEnabled = isVideoEnabled;

      try {
        stream = await webrtcService.getLocalStream(isAudioEnabled, isVideoEnabled);
      } catch (error: any) {
        console.error('Error accessing camera/microphone:', error);

        // Try audio only as fallback
        try {
          stream = await webrtcService.getLocalStream(true, false);
          videoEnabled = false;
          alert('Camera access denied or unavailable. Joining with audio only. You can enable video later from the controls.');
        } catch (audioError) {
          alert('Failed to access microphone. Please check permissions and try again.');
          navigate('/');
          return;
        }
      }

      setLocalStream(stream);

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      // Listen for track additions to the stream
      if (stream) {
        stream.onaddtrack = (event) => {
          console.log('Track added to stream:', event.track.kind);
          if (localVideoRef.current && localVideoRef.current.srcObject === stream) {
            // Refresh the video element
            localVideoRef.current.srcObject = stream;
          }
          // Update participant stream
          updateParticipant(newUserId, { stream });
        };
      }

      // Add self as participant
      addParticipant({
        id: newUserId,
        name: userName,
        stream: stream,
        audioEnabled: audioEnabled,
        videoEnabled: videoEnabled
      });

      // Join meeting
      socket.emit('join-meeting', {
        meetingId,
        userId: newUserId,
        userName,
        audioEnabled: audioEnabled,
        videoEnabled: videoEnabled
      });

      setupSocketListeners(socket, newUserId);
      setIsInMeeting(true);
      setIsConnecting(false);

    } catch (error) {
      console.error('Error initializing meeting:', error);
      alert('Failed to join meeting. Please try again.');
      navigate('/');
    }
  };

  const setupSocketListeners = (socket: any, myUserId: string) => {
    // User joined
    socket.on('user-joined', async (data: { userId: string; userName: string; audioEnabled: boolean; videoEnabled: boolean }) => {
      console.log('User joined:', data);

      addParticipant({
        id: data.userId,
        name: data.userName,
        audioEnabled: data.audioEnabled,
        videoEnabled: data.videoEnabled
      });

      // Create offer for new user
      const peerConnection = webrtcService.createPeerConnection(
        data.userId,
        (candidate) => {
          socket.emit('ice-candidate', {
            to: data.userId,
            candidate
          });
        },
        (stream) => {
          setRemoteStreams(prev => new Map(prev).set(data.userId, stream));
          updateParticipant(data.userId, { stream });
        }
      );

      const offer = await webrtcService.createOffer(data.userId);
      socket.emit('offer', {
        to: data.userId,
        offer
      });
    });

    // Receive offer
    socket.on('offer', async (data: { from: string; offer: RTCSessionDescriptionInit }) => {
      console.log('Received offer from:', data.from);

      const peerConnection = webrtcService.createPeerConnection(
        data.from,
        (candidate) => {
          socket.emit('ice-candidate', {
            to: data.from,
            candidate
          });
        },
        (stream) => {
          setRemoteStreams(prev => new Map(prev).set(data.from, stream));
          updateParticipant(data.from, { stream });
        }
      );

      await webrtcService.setRemoteDescription(data.from, data.offer);
      const answer = await webrtcService.createAnswer(data.from);

      socket.emit('answer', {
        to: data.from,
        answer
      });
    });

    // Receive answer
    socket.on('answer', async (data: { from: string; answer: RTCSessionDescriptionInit }) => {
      console.log('Received answer from:', data.from);
      await webrtcService.setRemoteDescription(data.from, data.answer);
    });

    // Receive ICE candidate
    socket.on('ice-candidate', async (data: { from: string; candidate: RTCIceCandidateInit }) => {
      await webrtcService.addIceCandidate(data.from, data.candidate);
    });

    // User disconnected
    socket.on('user-disconnected', (data: { userId: string }) => {
      console.log('User disconnected:', data.userId);
      webrtcService.closePeerConnection(data.userId);
      setRemoteStreams(prev => {
        const newStreams = new Map(prev);
        newStreams.delete(data.userId);
        return newStreams;
      });
      removeParticipant(data.userId);
    });

    // Media state changed
    socket.on('media-state-changed', (data: { userId: string; audioEnabled?: boolean; videoEnabled?: boolean }) => {
      updateParticipant(data.userId, {
        audioEnabled: data.audioEnabled ?? undefined,
        videoEnabled: data.videoEnabled ?? undefined
      });
    });

    // Existing participants
    socket.on('existing-participants', (participants: any[]) => {
      console.log('Existing participants:', participants);
      participants.forEach(p => {
        if (p.userId !== myUserId) {
          addParticipant({
            id: p.userId,
            name: p.userName,
            audioEnabled: p.audioEnabled,
            videoEnabled: p.videoEnabled
          });
        }
      });
    });
  };

  const cleanup = () => {
    socketService.disconnect();
    webrtcService.closeAllConnections();
    setIsInMeeting(false);

    if (localStream) {
      localStream.getTracks().forEach(track => track.stop());
    }
  };

  const handleLeaveMeeting = () => {
    cleanup();
    reset();
    navigate('/');
  };

  if (isConnecting) {
    return (
      <div className="meeting-room loading">
        <div className="loading-spinner"></div>
        <p>Joining meeting...</p>
      </div>
    );
  }

  return (
    <div className="meeting-room">
      <div className="meeting-header">
        <div className="meeting-info">
          <h2>Meeting ID: {meetingId}</h2>
          <span className="meeting-time">{new Date().toLocaleTimeString()}</span>
        </div>
      </div>

      <div className="meeting-content">
        <div className={`video-container ${isChatOpen || isParticipantsOpen ? 'with-sidebar' : ''}`}>
          <VideoGrid localVideoRef={localVideoRef} />
        </div>

        {isChatOpen && (
          <div className="sidebar">
            <Chat />
          </div>
        )}

        {isParticipantsOpen && (
          <div className="sidebar">
            <ParticipantsList />
          </div>
        )}
      </div>

      <MeetingControls onLeaveMeeting={handleLeaveMeeting} />
    </div>
  );
}
