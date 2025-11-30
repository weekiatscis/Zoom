import { useMeetingStore } from '../store/useMeetingStore';
import './ParticipantsList.css';

export default function ParticipantsList() {
  const { participants, userId } = useMeetingStore();
  const participantsArray = Array.from(participants.values());

  return (
    <div className="participants-container">
      <div className="participants-header">
        <h3>Participants ({participantsArray.length})</h3>
      </div>

      <div className="participants-list">
        {participantsArray.map((participant) => (
          <div
            key={participant.id}
            className={`participant-item ${participant.id === userId ? 'current-user' : ''}`}
          >
            <div className="participant-avatar">
              {participant.name.charAt(0).toUpperCase()}
            </div>

            <div className="participant-details">
              <div className="participant-name">
                {participant.name}
                {participant.id === userId && <span className="you-label">(You)</span>}
              </div>

              <div className="participant-status">
                {!participant.audioEnabled && (
                  <svg className="status-icon muted" width="14" height="14" viewBox="0 0 24 24" fill="none">
                    <path d="M3 3L21 21M9 9V12C9 13.6569 10.3431 15 12 15C12.5506 15 13.0622 14.8478 13.5 14.5839M15 12V12C15 13.6569 13.6569 15 12 15V15C10.3431 15 9 13.6569 9 12V12M12 15V19M8 19H16M12 3C13.6569 3 15 4.34315 15 6V9" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
                  </svg>
                )}
                {!participant.videoEnabled && (
                  <svg className="status-icon video-off" width="14" height="14" viewBox="0 0 24 24" fill="none">
                    <path d="M3 3L21 21M10.5 10.5V16C10.5 17.1046 11.3954 18 12.5 18H18L14.5 14.5M21 8.61803V12M16 6H5C3.89543 6 3 6.89543 3 8V16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
                {participant.isScreenSharing && (
                  <span className="sharing-badge">Sharing</span>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
