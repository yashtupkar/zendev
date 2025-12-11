# Landing Page Generator - Technical Documentation

This document contains technical diagrams for the Landing Page Generator application, including workflow, use cases, entity relationships, class structure, activities, and sequences.

---

## 1. Workflow Diagram

This diagram shows the overall workflow of the landing page generation process.

```mermaid
flowchart TD
    Start([User Starts]) --> Login{User Logged In?}
    Login -->|No| Auth[Login/SignUp]
    Auth --> Login
    Login -->|Yes| Dashboard[Workspace Dashboard]
    Dashboard --> CreateNew{Create New Project?}
    CreateNew -->|Yes| Prompt[Enter Prompt]
    CreateNew -->|No| SelectProject[Select Existing Project]
    SelectProject --> LoadProject[Load Project Data]
    LoadProject --> Workspace[Workspace View]
    Prompt --> CheckTokens{Check User Tokens}
    CheckTokens -->|Insufficient| ErrorMsg[Show Error Message]
    ErrorMsg --> Prompt
    CheckTokens -->|Sufficient| Generate[Generate Landing Page]
    Generate --> Stream[Stream HTML Content]
    Stream --> SaveDB[(Save to Database)]
    SaveDB --> Workspace
    Workspace --> EditCode[Edit Code]
    Workspace --> Chat[Chat with AI]
    Workspace --> Preview[Preview Page]
    EditCode --> SaveChanges[Save Changes]
    SaveChanges --> UpdateDB[(Update Database)]
    UpdateDB --> Workspace
    Chat --> ProcessChat[Process Chat Message]
    ProcessChat --> CheckTokens2{Check Tokens}
    CheckTokens2 -->|Insufficient| ErrorMsg2[Show Error]
    CheckTokens2 -->|Sufficient| AIResponse[Get AI Response]
    AIResponse --> SaveChat[(Save Chat Message)]
    SaveChat --> DeductTokens[Deduct Tokens]
    DeductTokens --> Chat
    Preview --> Workspace
```

---

## 2. Use Case Diagram

This diagram shows the actors and their interactions with the system.

```mermaid
graph TB
    User((User))
    Admin((Admin))
    System((System))
    OpenRouter((OpenRouter API))

    User -->|Sign Up| Auth[Authentication]
    User -->|Sign In| Auth
    User -->|Google Login| Auth
    User -->|Create Landing Page| GeneratePage[Generate Landing Page]
    User -->|Edit Landing Page| EditPage[Edit Landing Page]
    User -->|View Preview| PreviewPage[Preview Landing Page]
    User -->|Chat with AI| ChatAI[Chat with AI]
    User -->|View Projects| ViewProjects[View Projects]
    User -->|Delete Project| DeleteProject[Delete Project]
    User -->|View Subscription| ViewSubscription[View Subscription]

    Admin -->|Manage Users| ManageUsers[Manage Users]
    Admin -->|View Analytics| ViewAnalytics[View Analytics]

    GeneratePage -->|Check Tokens| TokenManager[Token Management]
    ChatAI -->|Check Tokens| TokenManager
    GeneratePage -->|Stream Content| OpenRouter
    ChatAI -->|Get Response| OpenRouter
    GeneratePage -->|Save Data| Database[(Database)]
    ChatAI -->|Save Messages| Database
    EditPage -->|Update Data| Database
    ViewProjects -->|Fetch Data| Database
    DeleteProject -->|Delete Data| Database
    Auth -->|Store User| Database
    TokenManager -->|Update Tokens| Database
```

---

## 3. Entity Relationship Diagram (ER Diagram)

This diagram shows the database schema and relationships between entities.

```mermaid
graph LR
    subgraph User["<b>User</b><br/>_id: ObjectId PK<br/>email: string UK<br/>password: string<br/>username: string<br/>googleId: string<br/>name: string<br/>avatar: string<br/>subscription: ObjectId FK<br/>role: string<br/>isAccountVerified: boolean<br/>createdAt: date"]
    end

    subgraph Subscription["<b>Subscription</b><br/>_id: ObjectId PK<br/>userId: ObjectId FK<br/>plan: string<br/>tokensAllocated: number<br/>tokensUsed: number<br/>status: string<br/>subscribedAt: date<br/>expiresAt: date"]
    end

    subgraph LandingPage["<b>LandingPage</b><br/>_id: ObjectId PK<br/>sessionId: string UK<br/>userId: ObjectId FK<br/>title: string<br/>htmlContent: string<br/>createdAt: date<br/>updatedAt: date"]
    end

    subgraph ChatMessage["<b>ChatMessage</b><br/>_id: ObjectId PK<br/>sessionId: string<br/>userId: ObjectId FK<br/>role: string<br/>content: string<br/>createdAt: date"]
    end

    User -->|"1:1 has"| Subscription
    User -->|"1:N creates"| LandingPage
    User -->|"1:N sends"| ChatMessage
    LandingPage -->|"1:N has"| ChatMessage
```

---

## 4. Class Diagram

This diagram shows the class structure for both frontend and backend components.

```mermaid
classDiagram
    %% Backend Models
    class User {
        +email
        +password
        +subscription
    }

    class Subscription {
        +plan
        +tokensAllocated
        +tokensUsed
    }

    class LandingPage {
        +sessionId
        +htmlContent
    }

    class ChatMessage {
        +sessionId
        +role
        +content
    }

    %% Backend Services
    class LandingPageGenerator {
        +generateLandingPage()
    }

    class ChatService {
        +chatResponse()
    }

    class AuthMiddleware {
        +verifyToken()
    }

    class UserTokenManager {
        +checkUserTokens()
        +deductUserTokens()
    }

    %% Frontend Components
    class LandingPageWorkspace {
        +loadLandingPage()
        +handleCreateNew()
    }

    class ChatArea {
        +sendMessage()
    }

    class CodeEditor {
        +updateContent()
    }

    class PreviewPanel {
        +renderPreview()
    }

    %% Frontend State
    class AuthSlice {
        +login()
        +logout()
    }

    class LandingPageSlice {
        +setHtmlContent()
    }

    class ChatSlice {
        +addMessage()
    }

    %% Relationships
    User "1" --> "1" Subscription
    User "1" --> "*" LandingPage
    User "1" --> "*" ChatMessage
    LandingPage "1" --> "*" ChatMessage
    LandingPageGenerator --> ChatService
    AuthMiddleware --> User
    UserTokenManager --> Subscription
    LandingPageWorkspace --> ChatArea
    LandingPageWorkspace --> CodeEditor
    LandingPageWorkspace --> PreviewPanel
    LandingPageWorkspace --> AuthSlice
    LandingPageWorkspace --> LandingPageSlice
    LandingPageWorkspace --> ChatSlice
```

---

## 5. Activity Diagram

This diagram shows the detailed activity flow for generating a landing page.

```mermaid
flowchart TD
    Start([User Enters Prompt]) --> ValidateInput{Validate Input}
    ValidateInput -->|Invalid| ShowError[Show Error Message]
    ShowError --> Start
    ValidateInput -->|Valid| Authenticate[Authenticate User]
    Authenticate --> CheckAuth{Authenticated?}
    CheckAuth -->|No| RedirectLogin[Redirect to Login]
    CheckAuth -->|Yes| CheckTokens{Check User Tokens}
    CheckTokens -->|Insufficient| ShowTokenError[Show Token Error]
    ShowTokenError --> End1([End])
    CheckTokens -->|Sufficient| GetHistory[Get Chat History]
    GetHistory --> SaveUserMsg[Save User Message to DB]
    SaveUserMsg --> BuildPrompt[Build AI Prompt with History]
    BuildPrompt --> CallAPI[Call OpenRouter API]
    CallAPI --> StreamResponse{Stream Response?}
    StreamResponse -->|Yes| ProcessStream[Process Stream Chunks]
    ProcessStream --> ParseIntro{Parse Intro?}
    ParseIntro -->|Yes| SendIntro[Send Intro to Frontend]
    ParseIntro -->|No| ParseHTML[Parse HTML Content]
    SendIntro --> ParseHTML
    ParseHTML --> SendChunk[Send HTML Chunk to Frontend]
    SendChunk --> UpdateUI[Update UI in Real-time]
    UpdateUI --> MoreChunks{More Chunks?}
    MoreChunks -->|Yes| ProcessStream
    MoreChunks -->|No| SaveIntro[Save Intro to Chat]
    SaveIntro --> SaveHTML[Save HTML to Database]
    SaveHTML --> DeductTokens[Deduct User Tokens]
    DeductTokens --> SendComplete[Send Completion Signal]
    SendComplete --> UpdateRedux[Update Redux State]
    UpdateRedux --> SwitchView[Switch to Workspace View]
    SwitchView --> End2([End])
    StreamResponse -->|No| GetFullResponse[Get Full Response]
    GetFullResponse --> ParseFullHTML[Parse HTML from Response]
    ParseFullHTML --> SaveHTML
```

---

## 6. Sequence Diagram

This diagram shows the sequence of interactions between components during landing page generation.

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API
    participant AuthMiddleware
    participant TokenManager
    participant Database
    participant LandingPageService
    participant ChatService
    participant OpenRouter

    User->>Frontend: Enter prompt and click generate
    Frontend->>API: POST /api/landing-page/generate
    API->>AuthMiddleware: Verify JWT token
    AuthMiddleware-->>API: User authenticated
    API->>TokenManager: checkUserTokens(userId)
    TokenManager->>Database: Query Subscription
    Database-->>TokenManager: Subscription data
    TokenManager-->>API: Token check result

    alt Insufficient tokens
        API-->>Frontend: 403 Error: Insufficient tokens
        Frontend-->>User: Show error message
    else Sufficient tokens
        API->>Database: Get chat history by sessionId
        Database-->>API: Chat messages
        API->>Database: Save user message
        Database-->>API: Message saved

        API->>LandingPageService: generateLandingPage(prompt, history, stream=true)
        LandingPageService->>OpenRouter: POST /api/v1/chat/completions (stream)

        loop Stream chunks
            OpenRouter-->>LandingPageService: Stream chunk
            LandingPageService->>LandingPageService: Parse intro/HTML
            LandingPageService-->>API: Stream chunk data
            API-->>Frontend: SSE: data chunk
            Frontend->>Frontend: Update Redux state
            Frontend-->>User: Update UI in real-time
        end

        OpenRouter-->>LandingPageService: Stream complete
        LandingPageService-->>API: Generation complete

        API->>Database: Save/Update LandingPage
        Database-->>API: LandingPage saved
        API->>Database: Save intro message to ChatMessage
        Database-->>API: Message saved
        API->>TokenManager: deductUserTokens(userId, tokens)
        TokenManager->>Database: Update Subscription tokensUsed
        Database-->>TokenManager: Updated
        TokenManager-->>API: Tokens deducted

        API-->>Frontend: SSE: done=true
        Frontend->>Frontend: Switch to workspace view
        Frontend-->>User: Display generated page
    end
```

---

## 7. Chat Interaction Sequence Diagram

This diagram shows the sequence of interactions during a chat conversation.

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API
    participant AuthMiddleware
    participant TokenManager
    participant Database
    participant ChatService
    participant OpenRouter

    User->>Frontend: Type message and send
    Frontend->>API: POST /api/chat/message
    API->>AuthMiddleware: Verify JWT token
    AuthMiddleware-->>API: User authenticated
    API->>TokenManager: checkUserTokens(userId)
    TokenManager->>Database: Query Subscription
    Database-->>TokenManager: Subscription data
    TokenManager-->>API: Token check result

    alt Insufficient tokens
        API-->>Frontend: 403 Error: Insufficient tokens
        Frontend-->>User: Show error message
    else Sufficient tokens
        API->>Database: Get chat history by sessionId
        Database-->>API: Previous messages
        API->>Database: Save user message
        Database-->>API: Message saved

        API->>ChatService: chatResponse(message, history, stream=false)
        ChatService->>OpenRouter: POST /api/v1/chat/completions
        OpenRouter-->>ChatService: AI response
        ChatService-->>API: Response content

        API->>Database: Save assistant message
        Database-->>API: Message saved
        API->>TokenManager: deductUserTokens(userId, tokens)
        TokenManager->>Database: Update Subscription
        Database-->>TokenManager: Updated
        TokenManager-->>API: Tokens deducted

        API-->>Frontend: JSON response with message
        Frontend->>Frontend: Add message to Redux state
        Frontend->>Frontend: Update chat UI
        Frontend-->>User: Display AI response
    end
```

---

## 8. Authentication Flow Sequence Diagram

This diagram shows the authentication and authorization flow.

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API
    participant Database
    participant JWT

    alt Sign Up
        User->>Frontend: Enter email, password
        Frontend->>API: POST /auth/sign-up
        API->>Database: Check if email exists
        Database-->>API: User not found
        API->>API: Hash password
        API->>Database: Create User
        Database-->>API: User created
        API->>Database: Create Subscription (free plan)
        Database-->>API: Subscription created
        API->>JWT: Sign token
        JWT-->>API: JWT token
        API-->>Frontend: Token + User data
        Frontend->>Frontend: Store token in localStorage
        Frontend->>Frontend: Update Redux state
        Frontend-->>User: Redirect to workspace
    else Sign In
        User->>Frontend: Enter email, password
        Frontend->>API: POST /auth/sign-in
        API->>Database: Find user by email
        Database-->>API: User found
        API->>API: Compare password hash
        alt Invalid password
            API-->>Frontend: 401 Unauthorized
            Frontend-->>User: Show error
        else Valid password
            API->>Database: Ensure subscription exists
            Database-->>API: Subscription ready
            API->>JWT: Sign token
            JWT-->>API: JWT token
            API-->>Frontend: Token + User data
            Frontend->>Frontend: Store token
            Frontend-->>User: Redirect to workspace
        end
    else Google Login
        User->>Frontend: Click Google login
        Frontend->>Google: OAuth flow
        Google-->>Frontend: User info (sub, name, email, picture)
        Frontend->>API: POST /auth/google-login
        API->>Database: Find user by email
        alt User not found
            API->>Database: Create new user
            Database-->>API: User created
            API->>Database: Create subscription
            Database-->>API: Subscription created
        else User exists
            Database-->>API: User found
            API->>Database: Update Google info if needed
            Database-->>API: User updated
        end
        API->>JWT: Sign token
        JWT-->>API: JWT token
        API-->>Frontend: Token + User data
        Frontend->>Frontend: Store token
        Frontend-->>User: Redirect to workspace
    end

    Note over Frontend,API: All subsequent requests include<br/>Authorization: Bearer {token}
```

---

## 9. Project Management Activity Diagram

This diagram shows the activity flow for managing projects (landing pages).

```mermaid
flowchart TD
    Start([User in Workspace]) --> Action{User Action}

    Action -->|Create New| CreateNew[Generate New Session ID]
    CreateNew --> ResetState[Reset Redux State]
    ResetState --> ShowPrompt[Show Prompt View]
    ShowPrompt --> End1([End])

    Action -->|Select Existing| LoadProject[Load Project by Session ID]
    LoadProject --> FetchPage[Fetch Landing Page from API]
    FetchPage --> CheckExists{Page Exists?}
    CheckExists -->|No| ShowPrompt
    CheckExists -->|Yes| LoadHTML[Load HTML Content]
    LoadHTML --> LoadChat[Load Chat History]
    LoadChat --> UpdateState[Update Redux State]
    UpdateState --> ShowWorkspace[Show Workspace View]
    ShowWorkspace --> End2([End])

    Action -->|Edit Code| EditCode[User Edits HTML]
    EditCode --> AutoSave{Auto Save?}
    AutoSave -->|Yes| SaveToDB[Save to Database]
    AutoSave -->|No| ManualSave[User Clicks Save]
    ManualSave --> SaveToDB
    SaveToDB --> UpdateDB[(Update Database)]
    UpdateDB --> End3([End])

    Action -->|Delete Project| ConfirmDelete{Confirm Delete?}
    ConfirmDelete -->|No| Cancel[Cancel Action]
    Cancel --> End4([End])
    ConfirmDelete -->|Yes| DeletePage[Delete Landing Page]
    DeletePage --> DeleteChat[Delete Chat Messages]
    DeleteChat --> UpdateDB2[(Update Database)]
    UpdateDB2 --> RefreshList[Refresh Project List]
    RefreshList --> End5([End])

    Action -->|View Preview| RenderPreview[Render HTML in iframe]
    RenderPreview --> End6([End])
```

---

## 10. Token Management Flow Diagram

This diagram shows how token allocation and deduction works in the system.

```mermaid
flowchart TD
    Start([User Action Requires Tokens]) --> CheckTokens[Check User Tokens]
    CheckTokens --> QuerySub[Query Subscription from DB]
    QuerySub --> GetPlan[Get Subscription Plan]
    GetPlan --> CalculateRemaining[Calculate Remaining Tokens]
    CalculateRemaining --> CheckRemaining{Remaining > 0?}

    CheckRemaining -->|No| ShowError[Show Insufficient Tokens Error]
    ShowError --> SuggestUpgrade[Suggest Plan Upgrade]
    SuggestUpgrade --> End1([End])

    CheckRemaining -->|Yes| ProceedAction[Proceed with Action]
    ProceedAction --> ExecuteAction[Execute AI Action]
    ExecuteAction --> GetUsage[Get Token Usage from API]
    GetUsage --> DeductTokens[Deduct Tokens from Subscription]
    DeductTokens --> UpdateDB[(Update tokensUsed in DB)]
    UpdateDB --> CalculateNew[Calculate New Remaining]
    CalculateNew --> UpdateUI[Update UI with New Balance]
    UpdateUI --> End2([End])

    Note1[Free Plan: 1000 tokens]
    Note2[Tokens deducted after each AI request]
    Note3[Usage tracked per user]
```

---

## Diagram Summary

### 1. Workflow Diagram

Shows the high-level flow from user login to landing page generation and editing.

### 2. Use Case Diagram

Illustrates all actors (User, Admin) and their interactions with the system.

### 3. ER Diagram

Represents the database schema with relationships between User, Subscription, LandingPage, and ChatMessage entities.

### 4. Class Diagram

Shows the class structure for both frontend (React components, Redux slices) and backend (Models, Services, Middleware).

### 5. Activity Diagram

Details the step-by-step process of generating a landing page with token validation and streaming.

### 6. Sequence Diagram - Landing Page Generation

Shows the interaction sequence between all components during page generation.

### 7. Sequence Diagram - Chat Interaction

Shows the sequence of interactions during a chat conversation with the AI.

### 8. Sequence Diagram - Authentication Flow

Details the authentication process for sign-up, sign-in, and Google login.

### 9. Activity Diagram - Project Management

Shows the flow for creating, loading, editing, and deleting projects.

### 10. Token Management Flow Diagram

Illustrates how tokens are checked, used, and deducted throughout the system.

---

## Technology Stack

- **Frontend**: React, Redux, Vite, Tailwind CSS
- **Backend**: Node.js, Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT (JSON Web Tokens)
- **AI Service**: OpenRouter API (Claude Sonnet 4.5)
- **Streaming**: Server-Sent Events (SSE)

---

## Key Features

1. **User Authentication**: Email/password and Google OAuth
2. **Token-based Subscription System**: Free and paid plans
3. **AI-powered Landing Page Generation**: Using Claude AI
4. **Real-time Streaming**: SSE for live HTML generation
5. **Chat Interface**: AI assistant for page refinement
6. **Code Editor**: Edit generated HTML directly
7. **Live Preview**: Real-time preview of landing pages
8. **Project Management**: Create, view, edit, and delete projects

---

_Last Updated: 2025_
