const { db } = require('./lib/firebase');

async function clearPurchases() {
  console.log("Fetching purchases...");
  const snapshot = await db.collection('purchases').get();
  
  if (snapshot.empty) {
    console.log("No purchases found.");
    return;
  }

  const batch = db.batch();
  snapshot.docs.forEach((doc) => {
    batch.delete(doc.ref);
    console.log(`Queued deletion for purchase: ${doc.id}`);
  });

  await batch.commit();
  console.log(`Successfully deleted ${snapshot.size} purchase records.`);
}

clearPurchases().catch(console.error);
