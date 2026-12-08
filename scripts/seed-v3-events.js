const { db } = require('../backend/lib/firebase');
const events = require('../webapp/scripts/events.json');

async function seedEvents() {
  const batch = db.batch();
  
  for (let i = 0; i < events.length; i++) {
    const rawEvent = events[i];
    const newId = 'evt_' + rawEvent.id.replace(/-/g, '_');
    const docRef = db.collection('events').doc(newId);
    const privateRef = db.collection('events_private').doc(newId);
    
    // First event is upcoming, others are past
    const isUpcoming = i === 0;
    
    const v3Event = {
      id: newId,
      cmsState: {
        status: 'Published',
        createdBy: 'admin_uid',
        lastModified: new Date().toISOString()
      },
      pricing: {
        currency: 'INR',
        cost: 49,
        isFree: false,
        capacity: 100,
        seatsSold: 0,
        showCapacity: true,
        showSoldOut: true
      },
      publicMetadata: {
        title: rawEvent.title,
        summary: rawEvent.summary,
        date: rawEvent.date,
        format: rawEvent.format,
        speaker: rawEvent.speaker,
        location: rawEvent.location,
        posterImage: rawEvent.image || ''
      }
    };
    
    const privateContent = {
      eventId: newId,
      meetingUrl: isUpcoming ? 'https://meet.google.com/abc-defg-hij' : '',
      communityUrl: isUpcoming ? 'https://discord.gg/quantumveda' : '',
      resources: isUpcoming ? [{ title: 'Pre-reading Guide', url: '/resources/guide.pdf' }] : [],
      gatedContent: {
        meetingUrl: isUpcoming ? 'https://meet.google.com/abc-defg-hij' : '',
        communityUrl: isUpcoming ? 'https://discord.gg/quantumveda' : '',
        resources: isUpcoming ? [{ title: 'Pre-reading Guide', url: '/resources/guide.pdf' }] : []
      }
    };

    batch.set(docRef, v3Event);
    batch.set(privateRef, privateContent);
  }
  
  await batch.commit();
  console.log('Successfully seeded V3 events and events_private data.');
}

seedEvents().catch(console.error);
