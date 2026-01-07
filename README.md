# 🔐 Auth Identity Service

A **production-ready authentication & identity management service** inspired by platforms like Auth0 and Clerk.

Built with **Node.js, Express, and MongoDB**, this project demonstrates real-world backend security, scalability, and architecture best practices.

---

## 🚀 Features

### Authentication
- JWT Access & Refresh Tokens
- Refresh Token Rotation
- HTTP-only secure cookies
- Session & device tracking
- Logout per device

### Security
- Password hashing with bcrypt
- Account lockout protection
- Rate limiting on auth endpoints
- Role-based access control (RBAC)
- API key authentication
- Audit logs for security events

### Account Management
- Email verification flow (mocked)
- Password reset with token expiry
- Session invalidation on password reset

### Architecture
- Modular & scalable structure
- Service-based business logic
- Centralized error handling
- Production-ready Express setup

---

## 🛠 Tech Stack

- Node.js
- Express.js
- MongoDB & Mongoose
- JWT
- bcrypt
- Zod
- Express Rate Limit

---

## ⚙️ Environment Variables

Create a `.env` file:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/auth_identity
JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_refresh_secret
ACCESS_TOKEN_EXPIRES_IN=15m
REFRESH_TOKEN_EXPIRES_IN=7d


Running the Project

npm install
npm run dev


Server runs on:

http://localhost:5000

🔑 API Overview
Register
POST /api/auth/register

Login
POST /api/auth/login

Refresh Token
POST /api/auth/refresh

Logout
POST /api/auth/logout
