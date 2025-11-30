import { useState } from 'react';
import { useMeetingStore } from '../store/useMeetingStore';
import webrtcService from '../services/webrtc';
import socketService from '../services/socket';
import './MeetingControls.css';

interface MeetingControlsProps {
  onLeaveMeeting: () => void;
}

export default function MeetingControls({ onLeaveMeeting }: MeetingControlsProps) {
  const {
    isAudioEnabled,
    isVideoEnabled,
    isScreenSharing,
    isChatOpen,
    isParticipantsOpen,
    toggleAudio,
    toggleVideo,
    setIsScreenSharing,
    toggleChat,
    toggleParticipants,
    userId
  } = useMeetingStore();

  const [showMoreMenu, setShowMoreMenu] = useState(false);

  const handleToggleAudio = () => {
    const newState = !isAudioEnabled;
    toggleAudio();
    webrtcService.toggleAudio(newState);

    socketService.emit('media-state-changed', {
      audioEnabled: newState
    });
  };

  const handleToggleVideo = async () => {
    const newState = !isVideoEnabled;

    try {
      await webrtcService.toggleVideo(newState);
      toggleVideo();

      socketService.emit('media-state-changed', {
        videoEnabled: newState
      });
    } catch (error) {
      console.error('Failed to toggle video:', error);
      alert('Failed to access camera. Please check your camera permissions and make sure no other application is using it.');
    }
  };

  const handleScreenShare = async () => {
    if (isScreenSharing) {
      webrtcService.stopScreenShare();
      setIsScreenSharing(false);

      // Switch back to camera
      const stream = webrtcService.getLocalStream();
      if (stream) {
        const videoTrack = stream.getVideoTracks()[0];
        // Notify peers about track change
        socketService.emit('screen-share-stopped');
      }
    } else {
      try {
        const screenStream = await webrtcService.getScreenStream();
        setIsScreenSharing(true);

        // Handle screen share stop
        screenStream.getVideoTracks()[0].onended = () => {
          setIsScreenSharing(false);
          socketService.emit('screen-share-stopped');
        };

        socketService.emit('screen-share-started');
      } catch (error) {
        console.error('Error sharing screen:', error);
      }
    }
  };

  const handleLeaveMeeting = () => {
    if (confirm('Are you sure you want to leave the meeting?')) {
      onLeaveMeeting();
    }
  };

  return (
    <div className="meeting-controls">
      <div className="controls-container">
        <div className="control-group">
          <button
            className={`control-btn ${!isAudioEnabled ? 'disabled' : ''}`}
            onClick={handleToggleAudio}
            title={isAudioEnabled ? 'Mute' : 'Unmute'}
          >
            {isAudioEnabled ? (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M12 1C11.4477 1 11 1.44772 11 2V12C11 12.5523 11.4477 13 12 13C12.5523 13 13 12.5523 13 12V2C13 1.44772 12.5523 1 12 1Z" fill="currentColor"/>
                <path d="M8 10C8 8.34315 9.34315 7 11 7V5C8.23858 5 6 7.23858 6 10V12C6 14.7614 8.23858 17 11 17V15C9.34315 15 8 13.6569 8 12V10Z" fill="currentColor"/>
                <path d="M16 10C16 8.34315 14.6569 7 13 7V5C15.7614 5 18 7.23858 18 10V12C18 14.7614 15.7614 17 13 17V15C14.6569 15 16 13.6569 16 12V10Z" fill="currentColor"/>
                <path d="M12 17V23" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                <path d="M8 23H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            ) : (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M3 3L21 21M9 9V12C9 13.6569 10.3431 15 12 15C12.5506 15 13.0622 14.8478 13.5 14.5839M15 12V12C15 13.6569 13.6569 15 12 15V15C10.3431 15 9 13.6569 9 12V12M12 15V19M8 19H16M12 3C13.6569 3 15 4.34315 15 6V9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              </svg>
            )}
            <span>{isAudioEnabled ? 'Mute' : 'Unmute'}</span>
          </button>

          <button
            className={`control-btn ${!isVideoEnabled ? 'disabled' : ''}`}
            onClick={handleToggleVideo}
            title={isVideoEnabled ? 'Stop Video' : 'Start Video'}
          >
            {isVideoEnabled ? (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M15 10L19.5528 7.72361C20.2177 7.39116 21 7.87465 21 8.61803V15.382C21 16.1253 20.2177 16.6088 19.5528 16.2764L15 14M5 18H13C14.1046 18 15 17.1046 15 16V8C15 6.89543 14.1046 6 13 6H5C3.89543 6 3 6.89543 3 8V16C3 17.1046 3.89543 18 5 18Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            ) : (
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M3 3L21 21M10.5 10.5V16C10.5 17.1046 11.3954 18 12.5 18H18L14.5 14.5M21 8.61803V12M16 6H5C3.89543 6 3 6.89543 3 8V16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            )}
            <span>{isVideoEnabled ? 'Stop Video' : 'Start Video'}</span>
          </button>
        </div>

        <div className="control-group">
          <button
            className={`control-btn ${isScreenSharing ? 'active' : ''}`}
            onClick={handleScreenShare}
            title="Share Screen"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <rect x="2" y="3" width="20" height="14" rx="2" stroke="currentColor" strokeWidth="2"/>
              <path d="M8 21H16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              <path d="M12 17V21" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
              <path d="M8 10L12 13L16 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span>{isScreenSharing ? 'Stop Share' : 'Share'}</span>
          </button>

          <button
            className={`control-btn ${isChatOpen ? 'active' : ''}`}
            onClick={toggleChat}
            title="Chat"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M8 12H8.01M12 12H12.01M16 12H16.01M21 12C21 16.4183 16.9706 20 12 20C10.4607 20 9.01172 19.6565 7.74467 19.0511L3 20L4.39499 16.28C3.51156 15.0423 3 13.5743 3 12C3 7.58172 7.02944 4 12 4C16.9706 4 21 7.58172 21 12Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span>Chat</span>
          </button>

          <button
            className={`control-btn ${isParticipantsOpen ? 'active' : ''}`}
            onClick={toggleParticipants}
            title="Participants"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M17 21V19C17 17.9391 16.5786 16.9217 15.8284 16.1716C15.0783 15.4214 14.0609 15 13 15H5C3.93913 15 2.92172 15.4214 2.17157 16.1716C1.42143 16.9217 1 17.9391 1 19V21M23 21V19C22.9993 18.1137 22.7044 17.2528 22.1614 16.5523C21.6184 15.8519 20.8581 15.3516 20 15.13M16 3.13C16.8604 3.3503 17.623 3.8507 18.1676 4.55231C18.7122 5.25392 19.0078 6.11683 19.0078 7.005C19.0078 7.89317 18.7122 8.75608 18.1676 9.45769C17.623 10.1593 16.8604 10.6597 16 10.88M13 7C13 9.20914 11.2091 11 9 11C6.79086 11 5 9.20914 5 7C5 4.79086 6.79086 3 9 3C11.2091 3 13 4.79086 13 7Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span>Participants</span>
          </button>
        </div>

        <div className="control-group">
          <button
            className="control-btn leave-btn"
            onClick={handleLeaveMeeting}
            title="Leave Meeting"
          >
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
              <path d="M15 3H19C19.5304 3 20.0391 3.21071 20.4142 3.58579C20.7893 3.96086 21 4.46957 21 5V19C21 19.5304 20.7893 20.0391 20.4142 20.4142C20.0391 20.7893 19.5304 21 19 21H15M10 17L15 12L10 7M15 12H3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <span>Leave</span>
          </button>
        </div>
      </div>
    </div>
  );
}
