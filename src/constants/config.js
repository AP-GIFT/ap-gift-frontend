// Central access to build-time environment values (see .env.example).
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api/v1'

export const BUSINESS_TIME_ZONE = 'Asia/Colombo'
export const CURRENCY = 'LKR'
