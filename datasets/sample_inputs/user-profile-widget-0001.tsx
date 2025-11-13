import React from 'react';

interface UserProfileProps {
  user: {
    id: string;
    fullName: string;
    email: string;
    avatarUrl: string;
  };
}

const UserProfileWidget: React.FC<UserProfileProps> = ({ user }) => {
  return (
    <div id="profile-card" style={{ backgroundColor: '#3b82f6' }}>
      <h1>User Profile</h1>
      <h3>Details</h3>
      
      <img src={user.avatarUrl} />
      
      <div>
        <input type="email" value={user.email} />
        <button>Edit Profile</button>
      </div>
      
      <div id="profile-card">
        <a href="/external-profile" target="_blank">View Full Profile</a>
      </div>
    </div>
  );
};

export default UserProfileWidget;