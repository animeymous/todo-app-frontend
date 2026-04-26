// lib/api.ts

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080/api/v1';

export const API_ENDPOINTS = {
  // Auth
  SIGNUP: `${API_BASE_URL}/auth/signup`,
  LOGIN: `${API_BASE_URL}/auth/login`,
  
  // User Profile
  USER_PROFILE: `${API_BASE_URL}/users/profile`,
  CHANGE_PASSWORD: `${API_BASE_URL}/users/change-password`,
  
  // Todos
  TODOS: `${API_BASE_URL}/todos`,
  TODO_BY_ID: (id: number) => `${API_BASE_URL}/todos/${id}`,
  TODO_RESTORE: (id: number) => `${API_BASE_URL}/todos/${id}/restore`,
  TODO_STATUS: (id: number, status: string) => `${API_BASE_URL}/todos/${id}/status?status=${status}`,
  TODO_DELETED: `${API_BASE_URL}/todos/deleted`,
  TODO_PERMANENT: (id: number) => `${API_BASE_URL}/todos/${id}/permanent`,
} as const;