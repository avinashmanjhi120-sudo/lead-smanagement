# LeadFlow – Lead Management System

A responsive full-stack CRM-style portfolio project built with HTML, CSS, JavaScript, Node.js, Express and MySQL.

## Features
- Dashboard cards for total, new, converted and today's follow-up leads
- Lead pipeline and conversion-rate summary
- Create, view, search, filter, update and delete leads
- Follow-up dates, lead source, assigned executive and remarks
- Responsive layout for desktop, tablet and mobile
- Parameterized SQL queries for safer database operations

## Requirements
- Node.js (LTS)
- MySQL Server and MySQL Workbench (or another MySQL client)

## Setup on Windows
1. Extract this folder.
2. Open the folder in VS Code.
3. Open a terminal and run `npm install`.
4. Open `database.sql` in MySQL Workbench and execute it.
5. Copy `.env.example` to a new file named `.env`.
6. Update DB_USER and DB_PASSWORD in `.env` to match your local MySQL account.
7. Run `npm start`.
8. Open `http://localhost:3000` in your browser.

## Important
- The sample leads in `database.sql` are demonstration data. Replace them with your own test data.
- This is a portfolio/demo starter, not production-ready software. Before real business use, add authentication, role-based permissions, audit logs, input validation, rate limiting, backups, HTTPS and secure deployment configuration.
- Keep `.env` private. Never upload real passwords to GitHub.

## Portfolio summary
**Lead Management System:** Developed a responsive CRM dashboard to organize customer enquiries, track lead status, schedule follow-ups and analyze conversion performance using JavaScript, Node.js, Express and MySQL.
