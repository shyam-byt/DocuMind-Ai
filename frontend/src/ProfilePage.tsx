
import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";

type ProfileForm = {
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  gender: string;
  house: string;
  street: string;
  city: string;
  state: string;
  pinCode: string;
  country: string;
  aadhaar: string;
  pan: string;
};

type Section = "personal" | "address" | "identity" | "security" | null;

type ProfilePageProps = {
  userName: string;
  token: string | null;
  apiUrl: string;
  onBack: () => void;
  onNameChange: (name: string) => void;
};

const emptyProfile: ProfileForm = {
  fullName: "",
  email: "",
  phone: "",
  dateOfBirth: "",
  gender: "",
  house: "",
  street: "",
  city: "",
  state: "",
  pinCode: "",
  country: "India",
  aadhaar: "",
  pan: "",
};

function isValidDate(value: string) {
  const parts = value.split("/");
  if (parts.length !== 3 || parts[0].length !== 2 || parts[1].length !== 2 || parts[2].length !== 4) return false;

  const day = Number(parts[0]);
  const month = Number(parts[1]);
  const year = Number(parts[2]);

  if (year < 1900 || year > new Date().getFullYear()) return false;

  const date = new Date(year, month - 1, day);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day &&
    date <= today;
}

function ProfilePage({ userName, token, apiUrl, onBack, onNameChange }: ProfilePageProps) {
  const location = useLocation();

  const [form, setForm] = useState<ProfileForm>({
    ...emptyProfile,
    fullName: userName || "",
  });

  const [originalForm, setOriginalForm] = useState<ProfileForm>(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Section>(null);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");

  const [showAadhaar, setShowAadhaar] = useState(false);
  const [showPan, setShowPan] = useState(false);
  const [aadhaarSaved, setAadhaarSaved] = useState(false);
  const [panSaved, setPanSaved] = useState(false);

  const updateField = (field: keyof ProfileForm, value: string) => {
    setForm(previous => ({ ...previous, [field]: value }));
    setMessage("");
  };

  const showError = (text: string) => {
    setMessageType("error");
    setMessage(text);
  };

  const loadProfile = useCallback(async () => {
    if (!token) {
      setLoading(false);
      showError("Please login again to access your profile.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${apiUrl}/profile/`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Unable to load profile.");

      const profile: ProfileForm = {
        fullName: data.full_name || "",
        email: data.email || "",
        phone: data.phone || "",
        dateOfBirth: data.date_of_birth || "",
        gender: data.gender || "",
        house: data.house || "",
        street: data.street || "",
        city: data.city || "",
        state: data.state || "",
        pinCode: data.pin_code || "",
        country: data.country || "India",
        aadhaar: "",
        pan: "",
      };

      setForm(profile);
      setOriginalForm(profile);
      setAadhaarSaved(Boolean(data.aadhaar));
      setPanSaved(Boolean(data.pan));
      setMessage("");
    } catch (error) {
      showError(error instanceof Error ? error.message : "Unable to load profile.");
    } finally {
      setLoading(false);
    }
  }, [apiUrl, token]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  // Automatically scroll to the selected profile section.
  useEffect(() => {
    if (loading) return;

    const sectionId = location.hash.replace("#", "");
    if (!sectionId) return;

    const timer = window.setTimeout(() => {
      document.getElementById(sectionId)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 150);

    return () => window.clearTimeout(timer);
  }, [loading, location.hash]);

  const startEditing = (section: Section) => {
    setOriginalForm(form);
    setEditing(section);
    setMessage("");
  };

  const cancelEditing = () => {
    setForm(originalForm);
    setEditing(null);
    setShowAadhaar(false);
    setShowPan(false);
    setMessage("");
  };

  const handleDateChange = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 8);
    let formatted = digits;

    if (digits.length > 4) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4, 8)}`;
    } else if (digits.length > 2) {
      formatted = `${digits.slice(0, 2)}/${digits.slice(2, 4)}`;
    }

    updateField("dateOfBirth", formatted);
  };

  const handleSave = async (section: Exclude<Section, null>) => {
    if (!token) {
      showError("Please login again.");
      return;
    }

    const fullName = form.fullName.trim();
    const phone = form.phone.trim();
    const pinCode = form.pinCode.trim();
    const aadhaar = form.aadhaar.trim();
    const pan = form.pan.trim().toUpperCase();

    if (section === "personal") {
      if (fullName.length < 2) return showError("Please enter your full name.");
      if (phone) {
        const digits = phone.replace(/\D/g, "");
        if (digits.length < 10 || digits.length > 15) return showError("Enter a valid mobile number.");
      }
      if (form.dateOfBirth && !isValidDate(form.dateOfBirth)) {
        return showError("Enter a valid date in DD/MM/YYYY format.");
      }
    }

    if (section === "address" && pinCode && !/^\d{6}$/.test(pinCode)) {
      return showError("PIN Code must contain exactly 6 digits.");
    }

    if (section === "identity") {
      if (aadhaar && !/^\d{12}$/.test(aadhaar)) return showError("Aadhaar must contain exactly 12 digits.");
      if (pan && !/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(pan)) return showError("Enter a valid PAN number.");
      if (!aadhaar && !pan) return showError("Enter Aadhaar or PAN to update.");
    }

    const profileData = {
      full_name: section === "personal" ? fullName : form.fullName,
      phone: section === "personal" ? phone || null : form.phone || null,
      date_of_birth: form.dateOfBirth || null,
      gender: form.gender || null,
      house: form.house.trim() || null,
      street: form.street.trim() || null,
      city: form.city.trim() || null,
      state: form.state.trim() || null,
      pin_code: pinCode || null,
      country: form.country.trim() || null,
      aadhaar: section === "identity" ? aadhaar || null : null,
      pan: section === "identity" ? pan || null : null,
    };

    try {
      setSaving(true);
      setMessage("");

      const response = await fetch(`${apiUrl}/profile/`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(profileData),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Unable to save changes.");

      if (section === "identity") {
        if (aadhaar) setAadhaarSaved(true);
        if (pan) setPanSaved(true);
        setForm(previous => ({ ...previous, aadhaar: "", pan: "" }));
      }

      if (section === "personal") onNameChange(fullName);

      setEditing(null);
      setShowAadhaar(false);
      setShowPan(false);

      await loadProfile();

      setMessageType("success");
      setMessage("Changes saved successfully.");
    } catch (error) {
      showError(error instanceof Error ? error.message : "Unable to save changes.");
    } finally {
      setSaving(false);
    }
  };

  const inputField = (
    label: string,
    field: keyof ProfileForm,
    placeholder: string,
    type = "text",
    maxLength?: number
  ) => (
    <div className="profile-field">
      <label htmlFor={`profile-${field}`}>{label}</label>
      <input
        id={`profile-${field}`}
        type={type}
        value={form[field]}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete="off"
        disabled={saving}
        onChange={event => updateField(field, event.target.value)}
      />
    </div>
  );

  const displayField = (label: string, value: string) => (
    <div className="profile-field">
      <label>{label}</label>
      <p className="profile-display-value">{value || "Not added yet"}</p>
    </div>
  );

  const sectionActions = (section: Exclude<Section, null>) => (
    <div className="profile-save-actions">
      {editing === section ? (
        <>
          <button type="button" className="secondary-button" onClick={cancelEditing} disabled={saving}>
            Cancel
          </button>
          <button type="button" className="primary-button" onClick={() => handleSave(section)} disabled={saving}>
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </>
      ) : (
        <button type="button" className="secondary-button" onClick={() => startEditing(section)}>
          Edit Details
        </button>
      )}
    </div>
  );

  if (loading) {
    return <div className="profile-page"><div className="panel profile-section"><p>Loading profile details...</p></div></div>;
  }

  return (
    <div className="profile-page">
      <div className="profile-page-header">
        <div>
          <p className="breadcrumb">Workspace / My Profile</p>
          <h2>My Profile</h2>
          <p className="page-description">Manage your personal information and account details.</p>
        </div>
        <button type="button" className="secondary-button" onClick={onBack}>← Back</button>
      </div>

      <div className="profile-overview panel">
        <div className="profile-large-avatar">{form.fullName.trim().charAt(0).toUpperCase() || "U"}</div>
        <div className="profile-overview-info">
          <h3>{form.fullName || "Your Name"}</h3>
          <p>{form.email || "Email not available"}</p>
          <span>Personal Workspace</span>
        </div>
      </div>

      {message && (
        <div className="notification" role={messageType === "error" ? "alert" : "status"}>
          {message}
        </div>
      )}

      <section id="personal" className="panel profile-section">
        <div className="profile-section-heading">
          <div><h3>Personal Details</h3><p>Your personal and contact information</p></div>
        </div>

        <div className="profile-form-grid">
          {editing === "personal" ? (
            <>
              {inputField("Full Name", "fullName", "Enter full name")}
              {displayField("Email Address", form.email)}
              {inputField("Mobile Number", "phone", "Enter mobile number", "tel", 15)}
              <div className="profile-field">
                <label>Date of Birth</label>
                <input value={form.dateOfBirth} placeholder="DD/MM/YYYY" maxLength={10} onChange={event => handleDateChange(event.target.value)} />
              </div>
              <div className="profile-field">
                <label>Gender</label>
                <select value={form.gender} onChange={event => updateField("gender", event.target.value)}>
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>
            </>
          ) : (
            <>
              {displayField("Full Name", form.fullName)}
              {displayField("Email Address", form.email)}
              {displayField("Mobile Number", form.phone)}
              {displayField("Date of Birth", form.dateOfBirth)}
              {displayField("Gender", form.gender)}
            </>
          )}
        </div>
        {sectionActions("personal")}
      </section>

      <section id="address" className="panel profile-section">
        <div className="profile-section-heading">
          <div><h3>Address Details</h3><p>Your residential address</p></div>
        </div>

        <div className="profile-form-grid">
          {editing === "address" ? (
            <>
              {inputField("House / Flat", "house", "Enter house or flat number")}
              {inputField("Street / Locality", "street", "Enter street or locality")}
              {inputField("City", "city", "Enter city")}
              {inputField("State", "state", "Enter state")}
              {inputField("PIN Code", "pinCode", "6-digit PIN code", "text", 6)}
              {inputField("Country", "country", "Enter country")}
            </>
          ) : (
            <>
              {displayField("House / Flat", form.house)}
              {displayField("Street / Locality", form.street)}
              {displayField("City", form.city)}
              {displayField("State", form.state)}
              {displayField("PIN Code", form.pinCode)}
              {displayField("Country", form.country)}
            </>
          )}
        </div>
        {sectionActions("address")}
      </section>

      <section id="identity" className="panel profile-section">
        <div className="profile-section-heading">
          <div><h3>Identity Details</h3><p>Aadhaar and PAN information</p></div>
          <span className="privacy-label">Private</span>
        </div>

        <div className="profile-form-grid">
          {editing === "identity" ? (
            <>
              <div className="profile-field">
                <label>Aadhaar Number</label>
                <div className="identity-input-wrapper">
                  <input
                    type={showAadhaar ? "text" : "password"}
                    value={form.aadhaar}
                    placeholder={aadhaarSaved ? "Saved securely — enter new number to update" : "12-digit Aadhaar number"}
                    maxLength={12}
                    inputMode="numeric"
                    onChange={event => updateField("aadhaar", event.target.value.replace(/\D/g, "").slice(0, 12))}
                  />
                  <button type="button" className="view-password-button" onClick={() => setShowAadhaar(!showAadhaar)}>
                    {showAadhaar ? "Hide" : "View"}
                  </button>
                </div>
              </div>

              <div className="profile-field">
                <label>PAN Number</label>
                <div className="identity-input-wrapper">
                  <input
                    type={showPan ? "text" : "password"}
                    value={form.pan}
                    placeholder={panSaved ? "Saved securely — enter new number to update" : "Enter PAN number"}
                    maxLength={10}
                    onChange={event => updateField("pan", event.target.value.toUpperCase())}
                  />
                  <button type="button" className="view-password-button" onClick={() => setShowPan(!showPan)}>
                    {showPan ? "Hide" : "View"}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <>
              {displayField("Aadhaar Number", aadhaarSaved ? "•••• •••• •••• (Saved securely)" : "Not added")}
              {displayField("PAN Number", panSaved ? "•••••••••• (Saved securely)" : "Not added")}
            </>
          )}
        </div>

        <p className="privacy-note">
          Your identity details are stored securely. Existing saved numbers are not replaced when left empty.
        </p>
        {sectionActions("identity")}
      </section>

      <section className="panel profile-section">
        <div className="profile-section-heading">
          <div><h3>Account Security</h3><p>Manage your account protection</p></div>
        </div>

        <div className="security-row">
          <div><strong>Password</strong><p>Manage your account password.</p></div>
          <span className="coming-soon">Coming Soon</span>
        </div>
        <div className="security-row">
          <div><strong>4-digit mPIN</strong><p>Securely unlock your DocuMind account.</p></div>
          <span className="coming-soon">Coming Soon</span>
        </div>
        <div className="security-row">
          <div><strong>Email Verification</strong><p>Verify your email address.</p></div>
          <span className="coming-soon">Coming Soon</span>
        </div>

        {sectionActions("security")}
      </section>
    </div>
  );
}

export default ProfilePage;
