const { db, FieldValue } = require('../backend/lib/firebase');

async function migrateEventsPrivate() {
  console.log('Starting migration to separate private links from public metadata...');
  const snapshot = await db.collection('events').get();

  if (snapshot.empty) {
    console.log('No events found in collection.');
    return;
  }

  const batch = db.batch();
  let migratedCount = 0;

  for (const doc of snapshot.docs) {
    const data = doc.data();
    const eventId = doc.id;
    const privateRef = db.collection('events_private').doc(eventId);
    const eventRef = db.collection('events').doc(eventId);

    const gatedContent = data.gatedContent || {
      meetingUrl: '',
      communityUrl: '',
      resources: []
    };

    const privateData = {
      eventId: eventId,
      meetingUrl: gatedContent.meetingUrl || '',
      communityUrl: gatedContent.communityUrl || '',
      resources: Array.isArray(gatedContent.resources) ? gatedContent.resources : [],
      gatedContent: {
        meetingUrl: gatedContent.meetingUrl || '',
        communityUrl: gatedContent.communityUrl || '',
        resources: Array.isArray(gatedContent.resources) ? gatedContent.resources : []
      }
    };

    batch.set(privateRef, privateData, { merge: true });

    if (data.gatedContent !== undefined) {
      batch.update(eventRef, {
        gatedContent: FieldValue.delete()
      });
    }

    migratedCount++;
    console.log(`Processed event ${eventId} -> private details queued.`);
  }

  await batch.commit();
  console.log(`Successfully migrated ${migratedCount} events to /events_private!`);
}

if (require.main === module) {
  migrateEventsPrivate().catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
}

module.exports = { migrateEventsPrivate };
