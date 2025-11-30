# Deploying to GitHub Pages

## 1. Initialize Git Repository (if not already done)

```bash
cd /home/ilya/projects/antigravity_block_drop_merge
git init
git add .
git commit -m "Initial commit: Physics Drop 2048 game"
```

## 2. Create GitHub Repository

1. Go to https://github.com/new
2. Name your repository (e.g., `physics-drop-2048`)
3. **Do NOT** initialize with README, .gitignore, or license
4. Click "Create repository"

## 3. Push to GitHub

```bash
# Replace YOUR_USERNAME with your GitHub username
git remote add origin https://github.com/YOUR_USERNAME/physics-drop-2048.git
git branch -M main
git push -u origin main
```

## 4. Enable GitHub Pages

### Option A: Using gh-pages branch (Recommended)

1. Install gh-pages package:
```bash
npm install --save-dev gh-pages
```

2. Add to `package.json` scripts:
```json
"scripts": {
  "deploy": "vite build && gh-pages -d dist"
}
```

3. Deploy:
```bash
npm run deploy
```

4. Go to your repository settings on GitHub:
   - Settings → Pages
   - Source: Deploy from branch
   - Branch: `gh-pages` → `/ (root)`
   - Save

### Option B: Using dist folder on main branch

1. Create `.nojekyll` file in dist:
```bash
touch dist/.nojekyll
```

2. Commit and push the dist folder:
```bash
git add dist
git commit -m "Add production build"
git push
```

3. Go to repository settings:
   - Settings → Pages
   - Source: Deploy from branch
   - Branch: `main` → `/dist`
   - Save

## 5. Access Your Game

After a few minutes, your game will be available at:
```
https://YOUR_USERNAME.github.io/physics-drop-2048/
```

## Notes

- The `dist` folder contains all the optimized, production-ready files
- GitHub Pages serves static files, so no npm/node is needed
- Updates: Just run `npm run build` and push changes (or `npm run deploy` if using gh-pages)
