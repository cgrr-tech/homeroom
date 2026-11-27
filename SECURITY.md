# Security

Homeroom keeps a student's classes, deadlines, contacts and grades, so it is built to keep them on their own Mac and away from everyone else.

## Reporting a problem

Please report security issues privately through **[Report a vulnerability](https://github.com/cgrr-tech/homeroom/security/advisories/new)** on this repository, not in a public issue. Include what you found and how to reproduce it. I'll reply as soon as I can and credit you in the fix if you'd like.

## How Homeroom protects your data

**Downloadable Mac app**
- Runs in the macOS App Sandbox. It can only read or write files you pick yourself in an Open or Save dialog.
- Has no server and loads nothing from the internet. Its pages come from inside the app, a strict content security policy blocks requests to anywhere else, and it refuses to navigate to outside pages or open new windows.
- Signed with the hardened runtime. Each release lists the SHA-256 of the download so you can check it wasn't changed.

**Full version (from source)**
- `server.py` only listens on `127.0.0.1`, so nothing else on your network can reach it. It checks the `Host` header to block DNS rebinding, and every API call needs a random token that changes each time it starts.
- Pages are sent with a strict content security policy (a per-launch nonce for the one inline script) and can't be framed by other sites.
- Opening a linked file never runs a program or script. Apps and scripts are shown in Finder instead.
- Linked files and folders must be inside your home folder.
- Homeroom Desk (`phone.py`) is off until you pair a phone. It needs a long random pairing key, shows no grades, notes or emails, and a phone can only check off assignments and log focus time. It uses plain HTTP on your local network, so use it only on a network you trust.

**Both**
- Data restored from a backup file is cleaned before it is shown, and everything a person types is escaped before it reaches the page.
- Your data never goes into this repository: `data/` is ignored by git.

## Supported versions

Only the latest release gets security fixes.
