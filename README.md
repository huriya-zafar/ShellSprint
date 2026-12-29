# ShellSprint — Interactive Linux Learning Platform

**Learn Linux commands. Practice in a safe terminal. Complete missions. Track your progress.**

🚀 **Live Demo:** [https://shell-sprint.vercel.app](https://shell-sprint.vercel.app)

**GitHub Repository:** [https://github.com/huriya-zafar/ShellSprint](https://github.com/huriya-zafar/ShellSprint)

ShellSprint is an interactive web-based learning platform designed to help beginners understand and practice Linux commands through structured lessons, a simulated terminal, practical missions, quizzes, and progress tracking.

Instead of learning commands through theory alone, users can explore commands, see their usage, experiment in a controlled terminal environment, and test their understanding through interactive activities.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [Linux Command Support](#linux-command-support)
- [Technology Stack](#technology-stack)
- [Application Pages](#application-pages)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Firebase Configuration](#firebase-configuration)
- [Firestore Security](#firestore-security)
- [Testing](#testing)
- [Production Build](#production-build)
- [Security and Limitations](#security-and-limitations)
- [Future Improvements](#future-improvements)

---

## Project Overview

Learning Linux can be challenging for beginners, especially when they do not have access to a Linux environment or are unfamiliar with command-line interfaces.

ShellSprint addresses this problem by providing a beginner-friendly learning environment where users can:

- Understand Linux commands through structured lessons.
- Practice commands in an interactive simulated terminal.
- Complete practical missions.
- Test their knowledge through quizzes.
- Monitor learning progress through a dashboard.

The platform combines theoretical learning with practical exercises in one place.

**Project Type:** Operating Systems Semester Project  
**Project Name:** ShellSprint  
**Platform:** Web Application  
**Terminal Environment:** Simulated Linux Terminal

---

## Key Features

### 1. Interactive 3D Homepage

- Modern dark-themed interface.
- Interactive 3D-inspired terminal experience.
- Floating Linux command labels.
- Navigation to the main learning sections.
- Responsive layout for desktop and mobile devices.

### 2. Linux Command Learning

A structured learning section covering 61 Linux commands.

Users can explore command explanations, syntax, examples, and usage information to understand how commands work.

Features include:

- Command search and filtering.
- Individual command lessons.
- Practical examples.
- Command explanations and limitations.

### 3. Simulated Linux Terminal

An interactive terminal where users can practice Linux commands without needing to install a Linux operating system.

Supported terminal features include:

- Command execution within the simulator.
- Directory and file operations.
- Reading and editing simulated files.
- Command history.
- Pipes (`|`).
- Output redirection (`>`).
- Append redirection (`>>`).

The simulator maintains its own virtual environment and does not execute commands on the user's actual computer.

### 4. Mission Mode

A practical learning section designed to turn command knowledge into problem-solving experience.

Users complete tasks based on Linux command usage and can track their mission completion.

### 5. Interactive Quiz System

A quiz section that allows users to test their understanding of Linux commands and concepts.

Features include:

- Interactive questions.
- Answer selection.
- Quiz submission.
- Answer review.
- Retry and retake functionality.
- Saved quiz attempts for authenticated users.

### 6. Progress Dashboard

A dashboard that provides an overview of the user's learning activity.

It tracks:

- Lesson progress.
- Completed lessons.
- Completed missions.
- Quiz attempts.
- Learning statistics.

### 7. User Authentication

Firebase Authentication provides account registration and login using email and password.

Users can:

- Create an account.
- Log in.
- Log out.
- Access their account-specific learning progress.

### 8. Cloud-Based Progress Storage

Firebase Firestore stores learning progress for authenticated users.

The application organizes progress into three main collections under each user:

- `lessons`
- `missions`
- `quizAttempts`

This allows users to access their saved learning activity across sessions.

### 9. Responsive Design

The interface is designed to work across different screen sizes, including desktop, tablet, and mobile devices.

---

## Linux Command Support

ShellSprint includes a collection of **61 Linux commands**.

The supported command catalog includes:

| Category | Commands |
|---|---|
| Navigation and directories | `pwd`, `ls`, `cd`, `mkdir`, `rmdir` |
| File management | `rm`, `touch`, `cp`, `mv`, `file`, `stat` |
| Text editing and viewing | `vi`, `nano`, `cat`, `less`, `head`, `tail` |
| Text processing | `sort`, `uniq`, `cmp`, `diff`, `grep`, `egrep`, `wc` |
| Searching | `locate`, `find`, `which` |
| System information | `whoami`, `id`, `hostname`, `uname`, `uptime`, `history`, `man` |
| Networking | `ip`, `ifconfig`, `ping`, `wget` |
| User and permission management | `chmod`, `chown`, `chgrp`, `useradd`, `usermod`, `userdel`, `passwd` |
| Package and service management | `sudo`, `systemctl`, `apt` |
| Compression and archives | `gzip`, `gunzip`, `zip`, `unzip` |
| Other utilities | `echo`, `bc`, `cal`, `script`, `clear`, `exit`, `reboot` |
| Development tools | `git`, `python3` |

The simulator also supports selected command combinations and shell-style features such as pipes and output redirection.

**Note:** These are simulated implementations of Linux commands. They are not a replacement for a real Linux operating system.

---

## Technology Stack

| Technology | Purpose |
|---|---|
| React | Frontend user interface |
| JavaScript (ES Modules) | Application logic |
| Vite | Development server and build tool |
| Tailwind CSS | Styling and responsive layouts |
| Firebase Authentication | User registration and login |
| Cloud Firestore | Cloud-based progress storage |
| Vitest | Unit testing |
| Playwright | End-to-end testing |
| Firebase Emulator | Firestore security rules testing |

---

## Application Pages

| Page | Route | Description |
|---|---|---|
| Home | `/` | Homepage and platform introduction |
| Learn | `/learn` | Linux command lessons |
| Missions | `/missions` | Practical Linux challenges |
| Quiz | `/quiz` | Interactive quizzes |
| Login | `/login` | User login |
| Register | `/register` | Account registration |
| Dashboard | `/dashboard` | Learning progress and analytics |
| Terminal | `/terminal` | Simulated Linux terminal |

---

## Project Structure

The application source code is organized into the following directories:

```text
ShellSprint/
│
├── public/
│
├── src/
│   ├── app/
│   ├── components/
│   ├── data/
│   ├── engine/
│   ├── features/
│   │   ├── auth/
│   │   └── progress/
│   ├── pages/
│   │   ├── Dashboard.jsx
│   │   ├── Home.jsx
│   │   ├── Learn.jsx
│   │   ├── Login.jsx
│   │   ├── Missions.jsx
│   │   ├── Quiz.jsx
│   │   ├── Register.jsx
│   │   └── Terminal.jsx
│   ├── services/
│   └── styles/
│
├── rules-tests/
│
├── e2e/
│
├── firestore.rules
├── firestore.indexes.json
├── firebase.json
├── .firebaserc
├── package.json
├── vite.config.js
└── README.md
```

---

## Getting Started

Follow these steps to run ShellSprint locally.

### Prerequisites

Install the following:

- Node.js (compatible with the project's Node.js engine requirement).
- npm.
- Git.
- A code editor such as Visual Studio Code.

Java 21 or newer is also required when running the Firestore emulator tests.

### 1. Clone the Repository

```bash
git clone https://github.com/huriya-zafar/ShellSprint.git
```

### 2. Navigate to the Project

```bash
cd ShellSprint
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start the Development Server

```bash
npm run dev
```

Open the local URL displayed in the terminal:

```text
http://localhost:5173/
```

---

## Firebase Configuration

ShellSprint uses Firebase Authentication and Cloud Firestore for account management and progress tracking.

### 1. Create a Firebase Project

Create a project in the Firebase Console:

https://console.firebase.google.com/

The configured project for this application is:

```text
shellsprint-d0658
```

### 2. Enable Authentication

In Firebase Console:

1. Open Authentication.
2. Navigate to Sign-in method.
3. Enable Email/Password authentication.

### 3. Enable Cloud Firestore

Create a Cloud Firestore database in the Firebase project.

The configured database location is:

```text
asia-south1
```

### 4. Configure Environment Variables

Create a `.env.local` file in the project root.

Add the following variables:

```env
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
```

Replace the placeholder values with the configuration from your Firebase project.

**Important:** Do not commit `.env.local` or expose private credentials.

If Firebase configuration is not provided, the application can still run in guest mode, but authenticated cloud progress features will not be available.

For production deployment, configure the required Vite environment variables in your hosting provider.

### 5. Deploy Firestore Security Rules

First, authenticate with Firebase:

```bash
npx firebase login
```

Then deploy the Firestore security rules:

```bash
npx firebase deploy --only firestore:rules --project shellsprint-d0658
```

---

## Firestore Security

ShellSprint uses Firestore security rules to protect user-specific learning data.

The security rules are designed to:

- Restrict access to a user's own progress records.
- Prevent other users from accessing private progress.
- Validate quiz attempt data.
- Prevent unauthorized modification of completed lessons and missions.
- Enforce ownership of user-specific records.

The rules are maintained in:

```text
firestore.rules
```

Firestore indexes are maintained in:

```text
firestore.indexes.json
```

---

## Testing

ShellSprint includes automated tests for the terminal engine, application features, user workflows, and Firestore security rules.

### 1. Unit Tests

Run:

```bash
npm test
```

The unit tests cover:

- Terminal engine.
- Authentication-related logic.
- Quiz functionality.
- Mission functionality.
- Lesson functionality.
- Progress statistics.

### 2. End-to-End Tests

Install the Playwright browser:

```bash
npx playwright install chromium
```

Run:

```bash
npm run e2e
```

The E2E tests cover important user workflows, including:

- Homepage navigation.
- Mobile responsiveness.
- Lesson search and navigation.
- Terminal interactions.
- Mission completion.
- Quiz submission and review.
- Dashboard access.
- Authentication-related navigation.

### 3. Firestore Security Rules Tests

Make sure Java 21 or newer is installed.

Run the Firestore emulator tests:

```bash
npx firebase emulators:exec --only firestore --project demo-shellsprint "npx vitest run rules-tests/firestore.test.js"
```

These tests verify:

- User ownership and access restrictions.
- Quiz attempt validation.
- Completed lesson and mission protection.

The emulator uses `demo-shellsprint` for local testing rather than deploying test data to the production Firebase project.

---

## Production Build

To generate an optimized production build:

```bash
npm run build
```

The generated production files are placed in:

```text
dist/
```

To preview the production build locally:

```bash
npm run preview
```

**Live Production Website:** [https://shell-sprint.vercel.app](https://shell-sprint.vercel.app)

---

## Security and Limitations

ShellSprint is designed as a learning simulator, not a full Linux operating system.

Important limitations:

- Commands execute inside the application's simulated environment.
- No commands are executed on the user's actual operating system.
- The simulator does not provide unrestricted access to system files.
- Command behavior is implemented according to the simulator's supported features and limits.
- Some real Linux command behavior may differ from its simulated implementation.
- Firebase cloud features require valid Firebase configuration and an internet connection.

These limitations make the platform suitable for beginner-level command practice without exposing the user's actual computer to terminal commands.

---

## Future Improvements

Potential future enhancements include:

- Additional Linux commands and advanced command combinations.
- More practical, scenario-based missions.
- Advanced terminal scripting exercises.
- Expanded quiz question banks.
- Additional learning analytics.
- More interactive Linux filesystem visualizations.
- Improved accessibility and learning support.

---

**Developed as an Operating Systems Semester Project.**
