# AI Landing Page Generator

An AI-powered landing page generator that creates beautiful HTML landing pages with Tailwind CSS using OpenRouter API.

## Features

- 🤖 **AI-Powered Generation**: Generate landing pages from natural language prompts
- 🎨 **Tailwind CSS**: All pages use Tailwind CSS for modern, responsive design
- 👁️ **Real-time Preview**: See your landing page update in real-time as it's generated
- 💬 **Chat Interface**: Refine and improve your landing pages through conversation
- 📝 **Code Editor**: View and edit the generated HTML code with Monaco Editor
- 🔐 **Authentication**: Secure JWT-based authentication system
- 📱 **Responsive**: Preview your pages in Mobile, Tablet, and Desktop views

## Tech Stack

### Backend
- Node.js + Express
- MongoDB with Mongoose
- JWT Authentication
- OpenRouter API integration
- Streaming responses for real-time updates

### Frontend
- React + Vite
- Redux Toolkit for state management
- Tailwind CSS for styling
- Monaco Editor for code editing
- React Router for navigation

## Setup Instructions

### Backend Setup

1. Navigate to the backend directory:
```bash
cd landing-page-generator/backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file:
```env
MONGO_URI=mongodb://localhost:27017/landing-page-generator
JWT_SECRET=your-secret-key-here
OPENROUTER_API_KEY=your-openrouter-api-key-here
PORT=5000
```

4. Start the server:
```bash
npm run dev
```

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd landing-page-generator/frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file:
```env
VITE_API_URL=http://localhost:5000
VITE_GOOGLE_CLIENT_ID=your-google-oauth-client-id
```

**Note:** To get a Google OAuth Client ID:
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable Google+ API
4. Go to "Credentials" → "Create Credentials" → "OAuth client ID"
5. Choose "Web application"
6. Add authorized JavaScript origins (e.g., `http://localhost:5173`)
7. Copy the Client ID to your `.env` file

4. Start the development server:
```bash
npm run dev
```

## Usage

1. **Sign Up/Login**: Create an account or sign in
2. **Create Landing Page**: Enter a prompt describing the landing page you want
3. **Watch it Generate**: See the HTML code and preview update in real-time
4. **Refine**: Use the chat interface to make changes and improvements
5. **Edit**: Modify the code directly in the Monaco Editor
6. **Preview**: Switch between Mobile, Tablet, and Desktop views

## Project Structure

```
landing-page-generator/
├── backend/
│   ├── Database/
│   │   └── DB-connection.js
│   ├── middleWares/
│   │   └── authMiddleware.js
│   ├── models/
│   │   ├── User.js
│   │   ├── LandingPageSchema.js
│   │   ├── ChatMessageSchema.js
│   │   └── Subscription.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── landingPage.js
│   │   └── chat.js
│   ├── services/
│   │   ├── LandingPageGenerator.js
│   │   └── ChatService.js
│   ├── utils/
│   │   └── userTokenManager.js
│   └── app.js
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── ChatArea.jsx
    │   │   ├── CodeEditor.jsx
    │   │   └── PreviewPanel.jsx
    │   ├── pages/
    │   │   ├── LoginPage.jsx
    │   │   ├── SignUpPage.jsx
    │   │   └── LandingPageWorkspace.jsx
    │   ├── redux/
    │   │   ├── store.js
    │   │   └── slices/
    │   ├── services/
    │   │   └── api.js
    │   └── App.jsx
    └── package.json
```

## API Endpoints

### Authentication
- `POST /auth/sign-up` - Register a new user
- `POST /auth/sign-in` - Login user

### Landing Pages
- `POST /api/landing-page/generate` - Generate landing page (streaming)
- `GET /api/landing-page/:sessionId` - Get landing page by session
- `PUT /api/landing-page/:sessionId` - Update landing page HTML
- `GET /api/landing-page/user/:userId` - Get all user's landing pages
- `DELETE /api/landing-page/:sessionId` - Delete landing page

### Chat
- `POST /api/chat/message` - Send chat message
- `GET /api/chat/:sessionId` - Get chat history

## License

MIT

