# 👻 GhostChat — Ephemeral Peer-to-Peer Chat

A modern, serverless, zero-backend, zero-database ephemeral chat application. 

Every message, image, and file lives **exclusively in browser memory** during the active session. When you refresh the page or close your tab, all data is instantly wiped.

---

## ✨ Features

- 🔒 **Zero Storage Anywhere**: No database, no backend server logs, no `localStorage` message history. Completely ephemeral.
- 📡 **Serverless Peer-to-Peer Broadcast**: Client 1 sends data and all connected peers in the room receive it in real-time.
- ⚡ **Dual P2P Sync Engine**:
  - **Cross-Device WebRTC**: Direct encrypted peer-to-peer data channels coordinated via vetted, high-uptime Port 443 signaling relays (`nos.lol`, `relay.primal.net`, `nostr.mom`, `relay.snort.social`) that work seamlessly through corporate firewalls and VPNs without non-standard ports.
  - **Cross-Tab BroadcastChannel**: Instantaneous 0ms transmission between tabs and windows on the same machine.
  - **Message Deduplication**: Intelligent LRU deduplication ensures messages received from either channel are rendered only once.
- 📋 **Clipboard Image Paste**: Press `Ctrl+V` (or `Cmd+V`) anywhere to paste an image directly from your clipboard, preview it, and send it.
- 🖼️ **Image & Media Previews**: Inline previews, click-to-zoom Lightbox modal, 1-click image download, and a **"Copy Image to Clipboard"** button.
- 📁 **File Sharing (up to 20MB)**: Share documents, PDFs, zip archives, code, audio, and videos with file badges and 1-click downloads.
- 🎯 **Drag & Drop**: Drag images or files directly into the chat window to stage them for sending.
- 🔗 **Shareable Room Links**: Join any room via URL hash (e.g., `https://your-app.vercel.app/#secret-room`). Share the link with friends to chat instantly.
- 🎭 **Ephemeral Identities**: Customizable session display names and vibrant avatar colors with a 1-click random generator.
- ⌨️ **Real-Time Typing Indicators**: See when peers are actively typing.
- 🚀 **100% Vercel Ready**: Pure client-side SPA with `vercel.json` rewrite routing.

---

## 🛠️ Tech Stack

- **Framework**: [React 19](https://react.dev/) + [Vite](https://vitejs.dev/) + [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/)
- **Networking**: Encrypted WebRTC DataChannels via `@trystero-p2p/nostr` (Port 443) + Native `BroadcastChannel`
- **Icons**: [Lucide React](https://lucide.dev/)

---

## 🚀 Quick Start (Local Development)

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev
```

Open `http://localhost:3000` in your browser. Open multiple tabs or a private window to test cross-tab real-time communication immediately!

---

## 🌐 Deploy to Vercel (1-Click Ready)

This application is fully client-side and requires **no environment variables, no API keys, and no backend**.

### Method 1: Using Vercel CLI
```bash
npx vercel
```

### Method 2: Import Git Repository into Vercel Dashboard
1. Push this repository to GitHub or GitLab.
2. In Vercel, click **"Add New Project"** and select the repository.
3. Vercel automatically detects the Vite configuration:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Click **Deploy**!

---

## 🧪 Testing the Application

1. **Two tabs on the same computer**: Open `http://localhost:3000` in two side-by-side tabs. Send a text message, attach a file, or paste an image from your clipboard into Tab 1 — Tab 2 receives it immediately.
2. **Two different devices / networks**: Deploy to Vercel or run with `npm run dev -- --host`. Open the URL on your phone and laptop (or share the room link `#my-room` with a friend). Peers discover each other over WebRTC and communicate peer-to-peer.
3. **Clipboard Paste**: Copy any screenshot or image to your clipboard, click into the chat box, and press `Ctrl+V` / `Cmd+V`. The image is staged and ready to send.
4. **Data Loss on Refresh**: Refresh or close the tab — all chat history disappears instantly. Zero traces left.

---

## 📄 License

MIT. 100% Free and Open Source.
