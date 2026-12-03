#/bin/bash
echo "lifecycle hook: postCreateCommand => start"

echo "Set node_modules permission"
sudo chown -R node:node node_modules
echo "Set node_modules permission: done"

echo "Set Git hooks"
echo "Set pre-push hook"
cp .devcontainer/scripts/git/pre-push .git/hooks
chmod +x .git/hooks/pre-push

echo "Installing deps"
npm i
echo "Installing deps: done"

echo "Installing Playwright browser (chromium) for e2e tests"
npx playwright install --with-deps chromium
echo "Installing Playwright browser: done"

echo "lifecycle hook: postCreateCommand => done"
