const fs = require('fs');
const path = './src/lib/data/events.json';
const events = JSON.parse(fs.readFileSync(path, 'utf8'));

events.unshift({
  "id": "gaia-revolution-2026",
  "title": "MISSION VIKRAM GUEST LECTURE SERIES: The Gaia Revolution",
  "status": "Upcoming",
  "date": "2026-10-15",
  "format": "Live webinar",
  "location": "Google Meet",
  "speaker": "Co-Chairperson of IVOA",
  "summary": "Join our exclusive Guest Lecture Series uncovering the newest view of the Milky Way galaxy. Registration INR 49.",
  "galleryLabel": "Event Registration",
  "registrationUrl": "https://wa.me/9118908095?text=Hello! I am interested in registering for the *MISSION VIKRAM GUEST LECTURE: The Gaia Revolution* at *INR 49*. Please guide me through the registration."
});

fs.writeFileSync(path, JSON.stringify(events, null, 2));
