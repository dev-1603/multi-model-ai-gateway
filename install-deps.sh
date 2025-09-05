#!/bin/bash

echo "Installing updated dependencies..."
npm install

echo "Checking TypeScript compilation..."
npm run build

echo "Done!"
