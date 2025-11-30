import { useEffect, useRef } from 'react';
import { Participant } from '../types';
import './VideoTile.css';

interface VideoTileProps {
  participant: Participant;
  isLocal: boolean;
  videoRef?: React.RefObject<HTMLVideoElement>;
}

export default function VideoTile({ participant, isLocal, videoRef }: VideoTileProps) {
  const internalVideoRef = useRef<HTMLVideoElement>(null);
  const activeVideoRef = videoRef || internalVideoRef;

  useEffect(() => {
    if (activeVideoRef.current && participant.stream) {
      activeVideoRef.current.srcObject = participant.stream;
    }
  }, [participant.stream]);

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className={`video-tile ${isLocal ? 'local' : 'remote'}`}>
      {participant.videoEnabled && participant.stream ? (
        <video
          ref={activeVideoRef}
          autoPlay
          playsInline
          muted={isLocal}
          className="video-element"
        />
      ) : (
        <div className="video-placeholder">
          <div className="avatar">
            {getInitials(participant.name)}
          </div>
        </div>
      )}

      <div className="video-overlay">
        <div className="participant-info">
          <span className="participant-name">
            {participant.name} {isLocal && '(You)'}
          </span>
          {!participant.audioEnabled && (
            <svg className="muted-icon" width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path d="M3 3L21 21M9 9V12C9 13.6569 10.3431 15 12 15C12.5506 15 13.0622 14.8478 13.5 14.5839M15 12V12C15 13.6569 13.6569 15 12 15V15C10.3431 15 9 13.6569 9 12V12M12 15V19M8 19H16M12 3C13.6569 3 15 4.34315 15 6V9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}
