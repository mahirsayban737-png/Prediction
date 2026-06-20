# World Cup Prediction League

A GitHub Pages-ready website for FIFA World Cup score predictions.

## Scoring

- Exact score correct: **1 point**
- One side's score correct: **0.5 point**
- Same participant name is counted together even when capital letters are different.

Example: actual score is `3-0`.

- `3-0` = 1 point
- `3-1` = 0.5 point
- `2-0` = 0.5 point
- `2-1` = 0 point

## Files

- `index.html` — website structure
- `styles.css` — design
- `app.js` — matches, predictions, scoring, leaderboard logic

## How to publish on GitHub Pages

1. Create a new GitHub repository.
2. Upload `index.html`, `styles.css`, `app.js`, and `README.md`.
3. Go to repository **Settings → Pages**.
4. Under **Build and deployment**, choose:
   - Source: `Deploy from a branch`
   - Branch: `main`
   - Folder: `/root`
5. Save. GitHub will give you a live website link.

## Important note about no-login predictions

GitHub Pages is static. That means it cannot save everyone's predictions to one shared database by itself.

This first version saves predictions in the visitor's own browser using `localStorage`. It also has Export/Import JSON tools so the organizer can move data between devices.

If you want every friend to submit predictions from different phones and all predictions appear for everyone automatically, you need a backend such as Firebase, Supabase, Google Sheets Apps Script, or a small server.
