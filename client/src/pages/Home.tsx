import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMeetingStore } from '../store/useMeetingStore';
import './Home.css';

export default function Home() {
  const navigate = useNavigate();
  const { setMeetingId, setUserName } = useMeetingStore();
  const [name, setName] = useState('');
  const [meetingIdInput, setMeetingIdInput] = useState('');

  const handleCreateMeeting = () => {
    if (!name.trim()) {
      alert('Please enter your name');
      return;
    }

    const newMeetingId = generateMeetingId();
    setUserName(name);
    setMeetingId(newMeetingId);
    navigate(`/meeting/${newMeetingId}`);
  };

  const handleJoinMeeting = () => {
    if (!name.trim()) {
      alert('Please enter your name');
      return;
    }

    if (!meetingIdInput.trim()) {
      alert('Please enter a meeting ID');
      return;
    }

    setUserName(name);
    setMeetingId(meetingIdInput);
    navigate(`/meeting/${meetingIdInput}`);
  };

  const generateMeetingId = (): string => {
    return Math.random().toString(36).substring(2, 11).toUpperCase();
  };

  return (
    <div className="home-container">
      <div className="home-content">
        <div className="home-header">
          <h1 className="app-title">
            <svg className="logo-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="2" width="9" height="9" rx="2" fill="#2D8CFF"/>
              <rect x="13" y="2" width="9" height="9" rx="2" fill="#2D8CFF"/>
              <rect x="2" y="13" width="9" height="9" rx="2" fill="#2D8CFF"/>
              <rect x="13" y="13" width="9" height="9" rx="2" fill="#2D8CFF"/>
            </svg>
            Zoom Clone
          </h1>
          <p className="app-subtitle">Video Conferencing Made Simple</p>
        </div>

        <div className="meeting-card">
          <div className="input-group">
            <label htmlFor="name">Your Name</label>
            <input
              id="name"
              type="text"
              placeholder="Enter your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleCreateMeeting()}
            />
          </div>

          <div className="actions">
            <button className="btn btn-primary" onClick={handleCreateMeeting}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M15 10L19.5528 7.72361C20.2177 7.39116 21 7.87465 21 8.61803V15.382C21 16.1253 20.2177 16.6088 19.5528 16.2764L15 14M5 18H13C14.1046 18 15 17.1046 15 16V8C15 6.89543 14.1046 6 13 6H5C3.89543 6 3 6.89543 3 8V16C3 17.1046 3.89543 18 5 18Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              New Meeting
            </button>
          </div>

          <div className="divider">
            <span>or</span>
          </div>

          <div className="input-group">
            <label htmlFor="meetingId">Meeting ID</label>
            <input
              id="meetingId"
              type="text"
              placeholder="Enter meeting ID"
              value={meetingIdInput}
              onChange={(e) => setMeetingIdInput(e.target.value.toUpperCase())}
              onKeyPress={(e) => e.key === 'Enter' && handleJoinMeeting()}
            />
          </div>

          <button className="btn btn-secondary" onClick={handleJoinMeeting}>
            Join Meeting
          </button>
        </div>

        <div className="features">
          <div className="feature">
            <div className="feature-icon">🎥</div>
            <div className="feature-text">HD Video & Audio</div>
          </div>
          <div className="feature">
            <div className="feature-icon">🖥️</div>
            <div className="feature-text">Screen Sharing</div>
          </div>
          <div className="feature">
            <div className="feature-icon">💬</div>
            <div className="feature-text">Real-time Chat</div>
          </div>
          <div className="feature">
            <div className="feature-icon">👥</div>
            <div className="feature-text">Multiple Participants</div>
          </div>
        </div>
      </div>
    </div>
  );
}
