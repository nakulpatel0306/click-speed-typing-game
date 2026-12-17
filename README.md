# Click - A Typing Speed Game

A typing practice game with a keyboard that types along with you. Pick a difficulty, type the passage, and watch your speed and accuracy update live while the board lights the next key and flashes every press. When you finish, the board turns into a heatmap of the keys you missed. Play it on **[GitHub Pages](https://nakulpatel0306.github.io/click-speed-typing-game/)**.

![Click mid-run: the passage half typed in white with the rest in lavender, 65 wpm and 97% accuracy above it, and a keyboard below with the next key, I, outlined in amber](docs/typing.png)

## At a Glance

- **Frontend:** React, Vite, plain CSS, Martian Mono
- **Backend (optional):** FastAPI, Uvicorn, MongoDB (Motor)
- **Platforms:** Any modern browser, desktop or phone
- **State:** Complete

## Features

- Easy, medium and hard passages, with Tab for a new one and Esc to restart
- The timer starts on your first key; words a minute, accuracy, time and progress update as you type
- Typed text turns white, mistakes turn rose, and an amber caret marks your place
- A full keyboard under the passage that lights the next key (and the right Shift for capitals and symbols) and flashes each press
- Accuracy counts every keystroke, so fixing a mistake doesn't erase it
- A results screen with your speed, accuracy and mistakes, over a heatmap of the keys you missed
- Runs entirely in the browser; with the backend running, passages come from its API and finished runs are saved to MongoDB

![Click's results screen: 87 words a minute and 93% accuracy with 5 mistakes, above the keyboard with T and H shaded rose as the most-missed keys and the space bar shaded lighter](docs/result.png)

## Project Structure

```
.
├── frontend/
│   ├── src/
│   │   ├── App.jsx          # The game: typing, stats, results and shortcuts
│   │   ├── Keyboard.jsx     # The board: next key, key presses and the missed-key heatmap
│   │   ├── keys.js          # Keyboard layout and which keys type each character
│   │   ├── passages.js      # Built-in passages, the same ones the backend serves
│   │   └── App.css
│   └── vite.config.js
├── backend/
│   ├── server.py            # API for practice text, results and stats
│   └── requirements.txt
├── backend_test.py          # Hits each endpoint and logs pass or fail
└── .github/workflows/       # Builds the frontend and deploys it to GitHub Pages
```

## Running Locally

The game needs only the frontend. With [Bun](https://bun.sh) installed:

```bash
git clone https://github.com/nakulpatel0306/click-speed-typing-game.git
cd click-speed-typing-game/frontend
bun install
bun run dev
```

Then open the URL Vite prints.

### With the backend

1. Start MongoDB locally (the backend expects `mongodb://localhost:27017`), then start the backend on port 5000:
   ```bash
   cd backend
   python3 -m venv venv && source venv/bin/activate   # Windows: venv\Scripts\activate
   pip install -r requirements.txt
   python server.py
   ```
2. Start the frontend pointed at it:
   ```bash
   cd frontend
   VITE_BACKEND_URL=http://localhost:5000 bun run dev
   ```

Optional backend env vars are `MONGO_URL` (defaults to `mongodb://localhost:27017`), `DB_NAME` (defaults to `typing_racer`), `HOST` and `PORT`. Practice text works without MongoDB; saving results and stats need it.

## API

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/practice-text?difficulty=easy\|medium\|hard` | Returns a passage for the chosen difficulty |
| `POST` | `/api/results` | Saves one session (`wpm`, `accuracy`, `time_taken`, `characters_typed`, `mistakes`, `text_length`, optional `user_id`); the server sets the timestamp |
| `GET` | `/api/stats?user_id=` | Total sessions, average WPM and accuracy, recent results (optionally for one `user_id`) |

With the backend and MongoDB up, run `python backend_test.py` from the repo root (needs `requests`) to check every endpoint.

## License

MIT, see [LICENSE](LICENSE). Martian Mono is under the SIL Open Font License.
