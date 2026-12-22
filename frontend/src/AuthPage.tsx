
import { useEffect, useState, type FormEvent } from "react";

type AuthUser = {
  id: number;
  full_name: string;
  email: string;
};

type AuthPageProps = {
  onLogin: (token: string, user: AuthUser) => void;
};

type GoogleCredentialResponse = {
  credential: string;
};

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: GoogleCredentialResponse) => void;
          }) => void;
          renderButton: (
            element: HTMLElement,
            options: Record<string, unknown>
          ) => void;
        };
      };
    };
  }
}

function OnboardingIllustration() {
  return (
    <svg
      className="onboarding-illustration"
      viewBox="0 0 420 390"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <ellipse cx="210" cy="215" rx="185" ry="150" fill="#EEE6FF" />
      <path
        d="M65 120C65 90 90 70 120 80L155 92L145 160L85 170C65 160 55 140 65 120Z"
        fill="#7138E8"
      />
      <path
        d="M105 170C105 225 155 230 175 205"
        stroke="#8554EB"
        strokeWidth="4"
        strokeDasharray="9 9"
        strokeLinecap="round"
      />
      <g transform="rotate(5 260 190)">
        <rect x="180" y="35" width="165" height="300" rx="32" fill="#4D1DCB" />
        <rect x="190" y="46" width="145" height="278" rx="25" fill="#FFFFFF" />
        <rect x="240" y="48" width="45" height="8" rx="4" fill="#4D1DCB" />
        <rect x="207" y="92" width="35" height="38" rx="8" fill="#EF4444" />
        <text x="214" y="116" fontSize="13" fontWeight="bold" fill="white">PDF</text>
        <rect x="252" y="98" width="65" height="7" rx="3" fill="#D9CCF8" />
        <rect x="252" y="113" width="55" height="7" rx="3" fill="#E8E0F8" />
        <rect x="207" y="151" width="35" height="38" rx="8" fill="#3785E8" />
        <text x="211" y="176" fontSize="13" fontWeight="bold" fill="white">W</text>
        <rect x="252" y="157" width="65" height="7" rx="3" fill="#D9CCF8" />
        <rect x="252" y="172" width="55" height="7" rx="3" fill="#E8E0F8" />
        <rect x="207" y="210" width="35" height="38" rx="8" fill="#35B77B" />
        <path d="M214 238L222 226L228 233L234 222" stroke="white" strokeWidth="3" />
        <rect x="252" y="216" width="65" height="7" rx="3" fill="#D9CCF8" />
        <rect x="252" y="231" width="55" height="7" rx="3" fill="#E8E0F8" />
      </g>
      <g>
        <rect x="110" y="255" width="215" height="105" rx="24" fill="#4B1BCB" />
        <rect x="110" y="270" width="215" height="90" rx="22" fill="#7037E9" />
        <path
          d="M190 255V240C190 227 200 217 213 217H252C265 217 275 227 275 240V255"
          fill="#5825D8"
        />
        <path
          d="M215 294C205 282 188 291 193 305C194 313 202 315 209 311L220 320L231 311C239 315 247 313 248 305C253 291 236 282 225 294L220 300L215 294Z"
          stroke="white"
          strokeWidth="4"
          strokeLinejoin="round"
        />
        <path d="M220 289V330" stroke="white" strokeWidth="3" />
      </g>
      <path d="M352 48L360 28M371 61L390 45M379 83L401 78" stroke="#6126D8" strokeWidth="8" strokeLinecap="round" />
      <path d="M155 48L160 30M172 54L187 39" stroke="#6126D8" strokeWidth="7" strokeLinecap="round" />
    </svg>
  );
}

function AuthLogo() {
  return (
    <div className="new-auth-brand">
      <svg viewBox="0 0 120 100" className="new-auth-logo-icon" fill="none">
        <path
          d="M22 8H73L100 35V75C100 82 95 87 88 87H22C15 87 10 82 10 75V20C10 13 15 8 22 8Z"
          fill="url(#docGradient)"
        />
        <path d="M73 8V29C73 33 76 36 80 36H100" stroke="white" strokeWidth="5" />
        <path d="M30 36H62M30 49H62M30 62H53" stroke="white" strokeWidth="5" strokeLinecap="round" />
        <circle cx="82" cy="72" r="23" fill="#7138E8" stroke="white" strokeWidth="4" />
        <path
          d="M82 55V89M82 62C73 53 65 62 70 69C63 75 70 84 78 80M82 62C91 53 99 62 94 69C101 75 94 84 86 80"
          stroke="white"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <defs>
          <linearGradient id="docGradient" x1="10" y1="8" x2="100" y2="87">
            <stop stopColor="#7138E8" />
            <stop offset="1" stopColor="#4315C5" />
          </linearGradient>
        </defs>
      </svg>
      <h1>DocuMind <span>AI</span></h1>
    </div>
  );
}

function AuthPage({ onLogin }: AuthPageProps) {
 const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";
  const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

  const [screen, setScreen] = useState<"splash" | "onboarding" | "auth">("splash");
  const [isSignup, setIsSignup] = useState(false);

  const [authMode, setAuthMode] = useState<
    "login" | "forgot" | "verify" | "reset"
  >("login");

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setScreen("onboarding");
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  const openLogin = () => {
    setScreen("auth");
    setIsSignup(false);
    setAuthMode("login");
    setError("");
    setSuccess("");
  };

  // Google Login
  const handleGoogleLogin = async (credential: string) => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_URL}/auth/google`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id_token: credential,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Google login failed.");
      }

      if (!data.access_token || !data.user) {
        throw new Error("Invalid server response.");
      }

      onLogin(data.access_token, data.user);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Google login failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Load Google Identity Services
  useEffect(() => {
    if (
      screen !== "auth" ||
      isSignup ||
      authMode !== "login"
    ) {
      return;
    }

    if (!GOOGLE_CLIENT_ID) {
      setError("Google Client ID is missing in frontend/.env.");
      return;
    }

    const renderGoogleButton = () => {
      const google = window.google;
      const buttonContainer = document.getElementById("google-login-button");

      if (!google || !buttonContainer) return;

      buttonContainer.innerHTML = "";

      google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          if (response.credential) {
            handleGoogleLogin(response.credential);
          }
        },
      });

    google.accounts.id.renderButton(buttonContainer, {
  theme: "outline",
  size: "large",
  width: Math.floor(buttonContainer.getBoundingClientRect().width),
  text: "continue_with",
  shape: "rectangular",
});
    };

    if (window.google) {
      renderGoogleButton();
      return;
    }

    const existingScript = document.getElementById("google-identity-script");

    if (existingScript) {
      existingScript.addEventListener("load", renderGoogleButton);
      return () => {
        existingScript.removeEventListener("load", renderGoogleButton);
      };
    }

    const script = document.createElement("script");
    script.id = "google-identity-script";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = renderGoogleButton;
    script.onerror = () => {
      setError("Unable to load Google Login. Please try again.");
    };

    document.head.appendChild(script);
  }, [screen, isSignup, authMode, GOOGLE_CLIENT_ID]);

  // Login and Signup
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (isSignup && fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const endpoint = isSignup ? "/auth/signup" : "/auth/login";

      const requestBody = isSignup
        ? {
            full_name: fullName.trim(),
            email: email.trim(),
            password,
          }
        : {
            email: email.trim(),
            password,
          };

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Authentication failed.");
      }

      if (!data.access_token || !data.user) {
        throw new Error("Invalid server response.");
      }

      onLogin(data.access_token, data.user);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // Send OTP
  const handleForgotPassword = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/forgot-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Unable to send OTP.");
      }

      setAuthMode("verify");
      setSuccess(data.message || "If this account exists, an OTP will be sent.");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Unable to send OTP."
      );
    } finally {
      setLoading(false);
    }
  };

  // Verify OTP
  const handleVerifyOTP = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/verify-reset-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          otp,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "OTP verification failed.");
      }

      setResetToken(data.reset_token);
      setAuthMode("reset");
      setSuccess("OTP verified successfully.");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "OTP verification failed."
      );
    } finally {
      setLoading(false);
    }
  };

  // Reset Password
  const handleResetPassword = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/auth/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reset_token: resetToken,
          new_password: password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || "Password reset failed.");
      }

      setPassword("");
      setOtp("");
      setResetToken("");
      setAuthMode("login");
      setSuccess("Password reset successfully. Please login.");
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Password reset failed."
      );
    } finally {
      setLoading(false);
    }
  };

  if (screen === "splash") {
    return (
      <div className="splash-page">
        <div className="splash-glow splash-glow-one" />
        <div className="splash-glow splash-glow-two" />
        <div className="splash-content">
          <div className="splash-logo"><span>D</span></div>
          <h1>DocuMind<span>-AI</span></h1>
          <p className="splash-tagline">Your Documents. One Intelligent Space.</p>
          <div className="splash-loader"><span /><span /><span /></div>
          <p className="splash-loading-text">Preparing your workspace...</p>
        </div>
        <div className="splash-footer">Secure · Smart · Simple</div>
      </div>
    );
  }

  if (screen === "onboarding") {
    return (
      <div className="onboarding-page">
        <div className="onboarding-decoration onboarding-decoration-top" />
        <div className="onboarding-decoration onboarding-decoration-bottom" />

        <button className="onboarding-skip" onClick={openLogin}>
          Skip <span>›</span>
        </button>

        <div className="onboarding-brand-icon">
          <div className="onboarding-document-icon">
            <span>▤</span>
            <div className="onboarding-brain">✿</div>
          </div>
        </div>

        <h1 className="onboarding-logo">DocuMind <span>AI</span></h1>
        <h2 className="onboarding-tagline">Your Documents,<br />Smarter with AI</h2>
        <div className="onboarding-underline" />
        <OnboardingIllustration />

        <div className="onboarding-description">
          <h2>Welcome to DocuMind AI!</h2>
          <p>Store, organize and get details<br />of your documents with AI.</p>
        </div>

        <div className="onboarding-features">
          <div className="onboarding-feature">
            <span className="feature-icon">🔒</span>
            <p>Keep Your<br />Documents Safe</p>
          </div>
          <div className="onboarding-feature">
            <span className="feature-icon">⚡</span>
            <p>Get Instant<br />Details</p>
          </div>
          <div className="onboarding-feature">
            <span className="feature-icon">✦</span>
            <p>Smarter<br />Insights</p>
          </div>
        </div>

        <button className="onboarding-start" onClick={openLogin}>
          Get Started <span>→</span>
        </button>

        <div className="onboarding-dots">
          <span className="active" /><span /><span />
        </div>
      </div>
    );
  }

  const isLoginScreen = authMode === "login";
  const isForgotScreen = authMode === "forgot";
  const isVerifyScreen = authMode === "verify";
  const isResetScreen = authMode === "reset";

  return (
    <div className="new-auth-page">
      <div className="new-auth-decoration new-auth-decoration-top" />
      <div className="new-auth-decoration new-auth-decoration-bottom" />
      <div className="new-auth-circle new-auth-circle-one" />
      <div className="new-auth-circle new-auth-circle-two" />

      <button
        type="button"
        className="new-auth-back"
        onClick={() => {
          if (authMode !== "login") {
            setAuthMode("login");
            setError("");
            setSuccess("");
          } else {
            setScreen("onboarding");
          }
        }}
        aria-label="Go back"
      >
        ‹
      </button>

      <div className="new-auth-content">
        <AuthLogo />

        <div className="new-auth-heading">
          <h2>
            {isSignup
              ? "Create Account!"
              : isForgotScreen
                ? "Forgot Password?"
                : isVerifyScreen
                  ? "Verify OTP"
                  : isResetScreen
                    ? "Create New Password"
                    : "Welcome Back!"}
          </h2>
          <p>
            {isSignup
              ? "Create your DocuMind account"
              : isForgotScreen
                ? "Enter your registered email address"
                : isVerifyScreen
                  ? `Enter the 6-digit OTP sent to ${email}`
                  : isResetScreen
                    ? "Choose a strong new password"
                    : "Login to your account"}
          </p>
        </div>

        {isLoginScreen || isSignup ? (
          <form className="new-auth-form" onSubmit={handleSubmit}>
            {isSignup && (
              <div className="new-auth-input-wrap">
                <span className="new-auth-field-icon">♙</span>
                <input
                  type="text"
                  value={fullName}
                  onChange={(event) => setFullName(event.target.value)}
                  placeholder="Full Name"
                  autoComplete="name"
                  required
                  minLength={2}
                  maxLength={150}
                />
              </div>
            )}

            <div className="new-auth-input-wrap">
              <span className="new-auth-field-icon">✉</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Email Address"
                autoComplete="email"
                required
              />
            </div>

            <div className="new-auth-input-wrap">
              <span className="new-auth-field-icon">♙</span>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Password"
                autoComplete={isSignup ? "new-password" : "current-password"}
                required
                minLength={8}
                maxLength={128}
              />
              <button
                type="button"
                className="new-auth-password-toggle"
                onClick={() => setShowPassword((previous) => !previous)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "◉" : "◎"}
              </button>
            </div>

            {!isSignup && (
              <button
                type="button"
                className="new-auth-forgot"
                onClick={() => {
                  setAuthMode("forgot");
                  setError("");
                  setSuccess("");
                }}
              >
                Forgot Password?
              </button>
            )}

            {error && <div className="new-auth-error" role="alert">{error}</div>}
            {success && <div className="new-auth-success" role="status">{success}</div>}

            <button
              type="submit"
              className="new-auth-submit"
              disabled={loading}
            >
              {loading
                ? "Please wait..."
                : isSignup
                  ? "Create Account"
                  : "Login"}
            </button>
          </form>
        ) : null}

        {isForgotScreen && (
          <form className="new-auth-form" onSubmit={handleForgotPassword}>
            <div className="new-auth-input-wrap">
              <span className="new-auth-field-icon">✉</span>
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Registered Email Address"
                autoComplete="email"
                required
              />
            </div>

            {error && <div className="new-auth-error" role="alert">{error}</div>}
            {success && <div className="new-auth-success" role="status">{success}</div>}

            <button className="new-auth-submit" type="submit" disabled={loading}>
              {loading ? "Sending OTP..." : "Send OTP"}
            </button>
          </form>
        )}

        {isVerifyScreen && (
          <form className="new-auth-form" onSubmit={handleVerifyOTP}>
            <div className="new-auth-input-wrap">
              <span className="new-auth-field-icon">⌑</span>
              <input
                type="text"
                inputMode="numeric"
                value={otp}
                onChange={(event) =>
                  setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))
                }
                placeholder="Enter 6-digit OTP"
                autoComplete="one-time-code"
                maxLength={6}
                required
              />
            </div>

            {error && <div className="new-auth-error" role="alert">{error}</div>}
            {success && <div className="new-auth-success" role="status">{success}</div>}

            <button className="new-auth-submit" type="submit" disabled={loading}>
              {loading ? "Verifying..." : "Verify OTP"}
            </button>

            <button
              type="button"
              className="new-auth-forgot"
              onClick={() => {
                setAuthMode("forgot");
                setOtp("");
                setError("");
                setSuccess("");
              }}
            >
              Request a new OTP
            </button>
          </form>
        )}

        {isResetScreen && (
          <form className="new-auth-form" onSubmit={handleResetPassword}>
            <div className="new-auth-input-wrap">
              <span className="new-auth-field-icon">♙</span>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="New Password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
              />
              <button
                type="button"
                className="new-auth-password-toggle"
                onClick={() => setShowPassword((previous) => !previous)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "◉" : "◎"}
              </button>
            </div>

            {error && <div className="new-auth-error" role="alert">{error}</div>}

            <button className="new-auth-submit" type="submit" disabled={loading}>
              {loading ? "Updating..." : "Reset Password"}
            </button>
          </form>
        )}

        {isLoginScreen && !isSignup && (
          <>
            <div className="new-auth-divider">
              <span />
              <b>OR</b>
              <span />
            </div>

            <div className="new-auth-google" id="google-login-button" />

            {loading && <p className="new-auth-loading">Signing in...</p>}
          </>
        )}

        {(isLoginScreen && !isSignup) && (
          <div className="new-auth-switch">
            <span>Don't have an account?</span>
            <button
              type="button"
              onClick={() => {
                setIsSignup(true);
                setError("");
                setSuccess("");
                setPassword("");
              }}
            >
              Sign Up
            </button>
          </div>
        )}

        {isSignup && (
          <div className="new-auth-switch">
            <span>Already have an account?</span>
            <button
              type="button"
              onClick={() => {
                setIsSignup(false);
                setError("");
                setSuccess("");
                setPassword("");
              }}
            >
              Login
            </button>
          </div>
        )}

        {(isForgotScreen || isVerifyScreen || isResetScreen) && (
          <div className="new-auth-switch">
            <button
              type="button"
              onClick={() => {
                setAuthMode("login");
                setError("");
                setSuccess("");
                setOtp("");
                setPassword("");
                setResetToken("");
              }}
            >
              Back to Login
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default AuthPage;
