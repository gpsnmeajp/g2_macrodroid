# G2 MacroDroid HTTP Poller

> [日本語版 README はこちら](README_ja.md)

A demo Even Hub app for the Even Realities G2 smart glasses.  
Periodically polls a MacroDroid HTTP server, parses the JSON response, and displays it on the G2 display.  
Converts G2 interactions (tap, swipe, etc.) into HTTP requests to MacroDroid, enabling Android device control from the G2 app.

The app can theoretically be published to the Even Hub app store. It has been confirmed to work under private testing.

![alt text](image.png)

## Why is this needed?

Even Hub apps have strict restrictions on external communication — you either need to set up an HTTPS server with an exact domain match or build a companion app communicating over localhost, both of which are quite cumbersome.  
In addition, the Even Hub SDK has limited access to smartphone data: GPS often doesn't work correctly, notifications can't be retrieved, and there are various other restrictions.

However, MacroDroid — a popular automation app for Android — can access and control virtually everything on an Android smartphone without any programming.  
MacroDroid also has a built-in HTTP server feature that is accessible from within the phone via localhost.

Combining the two means you can read and control Android from an Even Hub app. The possibilities are exciting.

On iOS, something similar may be achievable using Pythonista + iOS Shortcuts instead of MacroDroid, but this has not been verified.

## MacroDroid Setup

MacroDroid must be configured beforehand.

### Data Response

An example of MacroDroid responding to the G2 using an HTTP Server Request Trigger is shown below.  
The HTTP Server Response must include the `Access-Control-Allow-Origin` header set to `*`.

![alt text](image-1.png)

![alt text](image-2.png)

![alt text](image-3.png)

![alt text](image-4.png)

![alt text](image-5.png)

### Action Trigger

An example of MacroDroid receiving G2 interactions (tap, swipe) via an HTTP Server Request Trigger and converting them into music controls is shown below.  
The HTTP Server Response must include the `Access-Control-Allow-Origin` header set to `*`.

![alt text](image-6.png)

![alt text](image-7.png)

![alt text](image-8.png)

![alt text](image-9.png)

## Overview

- Vite + TypeScript app hosted in a Flutter WebView inside the Even Hub app
- Communicates with G2 glasses via the EvenAppBridge SDK
- Polling settings (port, path, interval) are persisted in SDK storage
- Polling target: `http://127.0.0.1:{port}/{path}` (localhost within the Even Hub app)

## Features

- Periodic polling of the configured URL (default: every second)
- Parses JSON responses — displays strings as-is, objects via `JSON.stringify`
- Port, path, and interval configurable from the WebUI (Even Hub settings screen)
- Settings persisted via SDK's `setLocalStorage` / `getLocalStorage` (restored after app restart)
- Console logs displayed in the WebUI (for debugging)

## Default Settings

| Setting  | Default   |
|----------|-----------|
| Port     | `8080`    |
| Path     | `g2/`     |
| Interval | `1000` ms |

## Setup

### Prerequisites

- Node.js 18 or later
- Even Hub app (with a registered developer account)
- MacroDroid HTTP server macro configured on the Android device

### Installation

```bash
npm install
```

### Start Development Server

```bash
npm run dev
```

Open `http://localhost:5173` in a browser to view the settings UI (sending to glasses only works inside Even Hub).

## Build & Deploy

### 1. Build

```bash
npm run build
```

Output is generated in the `dist/` directory.

### 2. Package

```bash
evenhub pack app.json .\dist\
```

This generates the `out.ehpk` file.

### 3. Upload to Even Hub

Log in to the [Even Hub Developer Portal](https://hub.evenrealities.com), upload `out.ehpk`, and register the app.

After registration, install it from **My Plugins** in the Even Hub app.

## MacroDroid Configuration Example

Create a macro in MacroDroid using the "HTTP Server" action to return JSON like the following:

```
GET http://127.0.0.1:8080/g2/
```

Example response:

```json
{"text": "Current temperature: 25°C"}
```

Or a plain string:

```json
"Hello from MacroDroid!"
```

## Project Structure

```
├── src/
│   └── main.ts          # Display logic for G2 glasses (HTTP polling)
├── index.html           # WebUI (settings screen + console)
├── app.json             # Even Hub app manifest
├── package.json
└── tsconfig.json
```

## Dependencies

| Package                              | Purpose                                  |
|--------------------------------------|------------------------------------------|
| `@evenrealities/even_hub_sdk`        | Communication with G2 glasses (EvenAppBridge) |
| `@evenrealities/evenhub-cli`         | `.ehpk` packaging (`evenhub pack`)       |
| `@evenrealities/evenhub-simulator`   | Simulator for development                |
| `vite`                               | Build tool                               |
| `typescript`                         | Type checking                            |
