
import { useNavigate } from "react-router-dom";

type SettingsProps = {
  userName: string;
  onLogout: () => void;
};

function Settings({ userName, onLogout }: SettingsProps) {
  const navigate = useNavigate();

  const openProfileSection = (section: string) => {
    navigate(`/profile#${section}`);
  };

  return (
    <div className="settings-page">
      <header className="page-header">
        <div>
          <p className="breadcrumb">Workspace / Settings</p>
          <h2>Settings</h2>
          <p className="page-description">
            Manage your account and application preferences.
          </p>
        </div>
      </header>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Account Information</h3>
            <p>Your personal workspace account.</p>
          </div>
        </div>

        <div className="settings-info">
          <div>
            <span className="field-label">Account Name</span>
            <p>{userName}</p>
          </div>
          <div>
            <span className="field-label">Workspace</span>
            <p>Personal Workspace</p>
          </div>
        </div>

        <button
          type="button"
          className="primary-button"
          onClick={() => openProfileSection("personal")}
        >
          Manage Profile
        </button>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Personal Information</h3>
            <p>Manage your personal and identity details.</p>
          </div>
        </div>

        <div className="settings-info">
          <div>
            <strong>Personal Details</strong>
            <p>Name, email, mobile number and date of birth.</p>
          </div>
          <button
            type="button"
            className="secondary-button"
            onClick={() => openProfileSection("personal")}
          >
            Edit Details
          </button>
        </div>

        <div className="settings-info">
          <div>
            <strong>Address Details</strong>
            <p>House, street, city, state and PIN code.</p>
          </div>
          <button
            type="button"
            className="secondary-button"
            onClick={() => openProfileSection("address")}
          >
            Edit Address
          </button>
        </div>

        <div className="settings-info">
          <div>
            <strong>Identity Details</strong>
            <p>Aadhaar and PAN information.</p>
          </div>
          <button
            type="button"
            className="secondary-button"
            onClick={() => openProfileSection("identity")}
          >
            Manage Identity
          </button>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Account Security</h3>
            <p>Keep your account secure.</p>
          </div>
        </div>

        <div className="settings-info">
          <div>
            <strong>Password & Login</strong>
            <p>Manage your account authentication.</p>
          </div>
          <span className="coming-soon">Coming Soon</span>
        </div>

        <div className="settings-info">
          <div>
            <strong>4-digit mPIN</strong>
            <p>Quick and secure account access.</p>
          </div>
          <span className="coming-soon">Coming Soon</span>
        </div>
      </section>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h3>Sign Out</h3>
            <p>Sign out of your DocuMind-AI account.</p>
          </div>
        </div>

        <button
          type="button"
          className="secondary-button"
          onClick={onLogout}
        >
          Logout
        </button>
      </section>
    </div>
  );
}

export default Settings;
