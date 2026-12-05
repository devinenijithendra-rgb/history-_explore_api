# ⏳ HistoryExplorer AI

### Explore the Past. Understand History. Discover the Future.

HistoryExplorer AI is an AI-powered web application that helps students and history enthusiasts explore historical events through simple, detailed, and easy-to-understand explanations.

Users can search for historical topics, understand their causes and impacts, explore important people and timelines, and save interesting topics for future reference.

---

## 🚀 Features

- **AI Historical Explanations** – Generate explanations of historical events using OpenAI.
- **Search Historical Events** – Search for historical topics such as Indian Independence and the French Revolution.
- **Detailed Information** – Explore summaries, causes, timelines, important people, impact, and significance.
- **User Authentication** – Sign up and log in using Supabase Authentication.
- **Save Topics** – Bookmark interesting historical topics.
- **Supabase Database** – Store historical events, bookmarks, and search history.
- **Responsive Design** – User-friendly interface for different screen sizes.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Website structure |
| CSS3 | Styling and responsive design |
| JavaScript | Frontend functionality |
| Node.js | Backend runtime |
| Express.js | Backend API |
| OpenAI API | AI-generated explanations |
| Supabase | Database and authentication |
| Git & GitHub | Version control |

## 📂 Project Structure

```text
HistoryExplorer_AI/
│
├── frontend/
│   ├── index.html
│   ├── style.css
│   ├── script.js
│   └── config.js
│
├── backend/
│   ├── server.js
│   ├── .env
│   ├── package.json
│   └── router/
│       └── history.js
│
├── database/
│   └── schema.sql
│
├── .gitignore
└── README.md
```

## ⚙️ Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/HistoryExplorer-AI.git
```

### 2. Navigate to the Project

```bash
cd HistoryExplorer-AI
```

### 3. Install Backend Dependencies

```bash
cd backend
npm install
```

### 4. Configure Environment Variables

Create a `.env` file inside the backend folder.

```env
PORT=3000
FRONTEND_ORIGIN=http://127.0.0.1:5500
OPENAI_API_KEY=YOUR_OPENAI_API_KEY
OPENAI_MODEL=gpt-4.1-mini
```

Replace `YOUR_OPENAI_API_KEY` with your actual OpenAI API key.

**Important:** Never upload your `.env` file or expose your API key on GitHub.

### 5. Configure Supabase

1. Create a project at https://supabase.com/.
2. Open Project Settings and find your API credentials.
3. Configure your Supabase URL and publishable/anon key in `frontend/config.js`.
4. Run the SQL commands from `database/schema.sql` in the Supabase SQL Editor.

Example `config.js`:

```javascript
window.APP_CONFIG = {
    SUPABASE_URL: "YOUR_SUPABASE_URL",
    SUPABASE_ANON_KEY: "YOUR_SUPABASE_KEY"
};
```

### 6. Start the Backend

From the backend directory:

```bash
node server.js
```

Backend URL:

```text
http://localhost:3000
```

### 7. Run the Frontend

Open the `frontend` folder in Visual Studio Code.

Run `index.html` using the Live Server extension.

Frontend URL:

```text
http://127.0.0.1:5500
```

## 🔌 API Endpoint

| Method | Endpoint | Description |
|---|---|---|
| GET | `/` | Backend status |
| GET | `/api/health` | API health check |
| POST | `/api/history/explain` | Generate historical explanations |

### Example API Request

```json
{
    "topic": "Indian Independence"
}
```

## 🗄️ Database

The project uses Supabase with the following tables:

- **events** – Stores historical event information.
- **bookmarks** – Stores users' saved historical topics.
- **search_history** – Stores users' search history.

Row Level Security (RLS) policies help protect user-specific records.

## 📸 Application Modules

1. Home Page
2. Explore Historical Events
3. AI Explanation
4. Historical Events
5. Saved Topics
6. User Login and Signup
7. About Section

## 🎯 Project Objective

The main objective of HistoryExplorer AI is to make learning history easier, more interactive, and accessible through artificial intelligence.

Instead of reading complicated historical information, users can search for an event and receive a structured explanation in simple language.

## 🔮 Future Enhancements

- Interactive historical maps.
- Historical event images and videos.
- Multilingual historical explanations.
- AI-powered history quizzes.
- Download explanations as PDF.
- Advanced search and filtering.
- Voice-based historical explanations.

## 👨‍💻 Developer

**Project Name:** HistoryExplorer AI

**Category:** Artificial Intelligence / Web Technology

**Purpose:** Educational Historical Exploration

---

⭐ If you find this project useful, consider giving the repository a star!

**Explore the Past. Understand the Present. Shape the Future.**
