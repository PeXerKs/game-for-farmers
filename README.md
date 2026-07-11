# Game for Farmers

A beautiful, premium, single-page farming simulation web game built with pure HTML, Vanilla CSS, and JavaScript.

## Features
- **Farming Grid**: Interactive plots of land where you can water and plant crops.
- **Dynamic Growth Stages**: Crops dynamically grow through several stages with smooth CSS transitions.
- **Harvest & Earn**: Harvest fully-grown crops to gain coins and XP.
- **Progression & Unlocks**: Level up to unlock new crop types (Wheat, Carrot, Tomato, Pumpkin, Strawberry, Golden Corn).
- **Weather System**: Watch the weather shift between Sunny, Rainy, and Cloudy, affecting crop watering automatically.
- **Synthesized Sound Effects**: Retro-style UI sounds generated entirely via the Web Audio API (no external asset dependencies!).
- **Local Progress Auto-saving**: Automatically saves your coins, XP, level, and plot status using `localStorage`.

## How to Run Local
1. Double-click or open `index.html` in any web browser.
2. (Optional) Run a local development server in this directory:
   ```bash
   npx http-server .
   ```

## Push to GitHub
If you haven't created the repository on GitHub yet:
1. Go to GitHub and create a new repository named **Game for farmers**.
2. Run the following commands in this directory:
   ```bash
   git add .
   git commit -m "Initial commit: basic premium farming game"
   git branch -M main
   git remote add origin https://github.com/YOUR_GITHUB_USERNAME/game-for-farmers.git
   git push -u origin main
   ```
