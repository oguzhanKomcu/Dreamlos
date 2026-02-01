export interface FirebaseConfig {
  apiKey: string;
  projectId: string;
}

export const FIREBASE_CONFIG: FirebaseConfig = {
  apiKey: "AIzaSyDuSvQ4cu79T6gqB0kUYXhta7p8UuEjEKg",
  projectId: "dreamapp-cab58",
};

export const FIREBASE_ID_API_BASE = "https://identitytoolkit.googleapis.com/v1";
export const FIREBASE_SECURE_TOKEN_API = "https://securetoken.googleapis.com/v1/token";

export interface FirebaseAuthResponse {
  idToken: string;
  email: string;
  refreshToken: string;
  expiresIn: string;
  localId: string;
  displayName?: string;
  registered?: boolean;
}

export interface FirebaseErrorResponse {
  error?: {
    code?: number;
    message?: string;
  };
}
