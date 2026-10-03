export interface User {
    id: string;
    username: string;
    email: string;
    createdAt: string;
    updatedAt: string;
}

export interface LoginRequest {
    username: string;
    password: string;
}

export interface SignupRequest {
    username: string;
    email: string;
    password: string;
    passwordConfirmation: string;
}

export interface UpdateProfileRequest {
    username: string;
    email: string;
}

export interface ChangePasswordRequest {
    currentPassword: string;
    newPassword: string;
    passwordConfirmation: string;
}

export interface ApiError {
    error: {
        code: string;
        message: string;
        field?: string;
    };
}

export interface AuthResponse {
    user: User;
}
