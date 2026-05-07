#!/bin/bash
# Script di build per Render

echo "📦 Installing root dependencies..."
npm install

echo "📦 Installing Prisma client..."
cd packages/core
npm install @prisma/client
npx prisma generate
cd ../..

echo "📦 Installing node-ical in sync-engine..."
cd packages/sync-engine
npm install node-ical
cd ../..

echo "🔨 Building TypeScript..."
npm run build