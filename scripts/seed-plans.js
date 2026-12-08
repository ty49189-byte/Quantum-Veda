const { db } = require('../backend/lib/firebase');

const PLANS_SEED = [
  {
    id: 'learners',
    title: 'Mission Vikram: Learners Program',
    trackId: 'learners',
    description: 'Foundational satellite systems, orbital dynamics, and space communication.',
    durationMonths: 3,
    durationLabel: '3 Months',
    kitIncluded: false,
    featured: false,
    features: [
      '2 Webinars per month with aerospace engineers',
      'Regular quizzes, orbital mechanics assignments & polls',
      'Verified Certificate in Space Technology & Mission Engineering',
      'Foundational aerospace skill development curriculum',
      'Access to exclusive community research channels'
    ],
    pricing: {
      currency: 'INR',
      earlyBirdPrice: 50,
      regularPrice: 99,
      earlyBirdLimit: 30,
      membersEnrolled: 0,
      totalCapacity: 150
    },
    campaign: {
      isTimeLimited: false,
      flashSaleStartsAt: null,
      flashSaleExpiresAt: null
    },
    status: 'active',
    updatedAt: new Date().toISOString()
  },
  {
    id: 'innovators',
    title: 'Mission Vikram: Innovators Program',
    trackId: 'innovators',
    description: 'Apply engineering practically on active satellite projects, simulation labs, and hackathons.',
    durationMonths: 6,
    durationLabel: '6 Months',
    kitIncluded: false,
    featured: true,
    features: [
      'All Learners Program benefits included',
      'Participate in active satellite projects (e.g. CubeSat, VAYUSAT)',
      'Letter of Recommendation (LOR) & Impact Certificate',
      'Monthly aerospace engineering competitions & simulation labs',
      'Direct technical mentorship and design reviews'
    ],
    pricing: {
      currency: 'INR',
      earlyBirdPrice: 399,
      regularPrice: 599,
      earlyBirdLimit: 20,
      membersEnrolled: 0,
      totalCapacity: 100
    },
    campaign: {
      isTimeLimited: false,
      flashSaleStartsAt: null,
      flashSaleExpiresAt: null
    },
    status: 'active',
    updatedAt: new Date().toISOString()
  },
  {
    id: 'builder_no_kit',
    title: 'Mission Vikram: Builder Program (Digital Track)',
    trackId: 'builder',
    description: 'Full cohort internship and satellite engineering track without hardware shipping.',
    durationMonths: 12,
    durationLabel: '12 Months (1 Year)',
    kitIncluded: false,
    featured: false,
    features: [
      'All Innovators Program benefits included',
      '6-Month verified aerospace internship opportunity (min 4 months)',
      'Direct satellite payload engineering & telemetry development',
      'Exclusive closed-door engineering webinars with CTO & founders',
      'Priority consideration for hardware deployment cohort'
    ],
    pricing: {
      currency: 'INR',
      earlyBirdPrice: 999,
      regularPrice: 1999,
      earlyBirdLimit: 10,
      membersEnrolled: 0,
      totalCapacity: 50
    },
    campaign: {
      isTimeLimited: false,
      flashSaleStartsAt: null,
      flashSaleExpiresAt: null
    },
    status: 'active',
    updatedAt: new Date().toISOString()
  },
  {
    id: 'builder_with_kit',
    title: 'Mission Vikram: Builder Program (With Hardware Kit)',
    trackId: 'builder',
    description: 'The complete hands-on satellite builder experience with shipped electronics and lab hardware.',
    durationMonths: 12,
    durationLabel: '12 Months (1 Year)',
    kitIncluded: true,
    featured: false,
    features: [
      'All Builder Program Digital benefits included',
      'Physical Quantum Veda Hardware Kit (electronics, sensors & goodies)',
      'Shipped directly to student location across India',
      'Hands-on payload integration lab sessions & assembly guides',
      '6-Month verified research internship opportunity'
    ],
    pricing: {
      currency: 'INR',
      earlyBirdPrice: 1499,
      regularPrice: 2299,
      earlyBirdLimit: 10,
      membersEnrolled: 0,
      totalCapacity: 50
    },
    campaign: {
      isTimeLimited: false,
      flashSaleStartsAt: null,
      flashSaleExpiresAt: null
    },
    status: 'active',
    updatedAt: new Date().toISOString()
  }
];

async function seedPlans() {
  console.log('Seeding plans collection into Firestore...');
  
  // Calculate existing purchases to seed accurate membersEnrolled
  const purchasesSnap = await db.collection('purchases').get();
  const existingCounts = {
    learners: 0,
    innovators: 0,
    builder_no_kit: 0,
    builder_with_kit: 0
  };

  purchasesSnap.docs.forEach(doc => {
    const data = doc.data();
    const isPaid = ['completed', 'success', 'captured', 'paid'].includes((data.status || '').toLowerCase());
    if (isPaid && (data.itemType === 'plan' || data.planId)) {
      const p = (data.planId || '').toLowerCase();
      if (p.includes('learner')) existingCounts.learners++;
      else if (p.includes('innovator')) existingCounts.innovators++;
      else if (p.includes('kit') || (data.financials?.amountPaid || 0) >= 1400) existingCounts.builder_with_kit++;
      else if (p.includes('builder') || p.includes('fellowship')) existingCounts.builder_no_kit++;
    }
  });

  console.log('Existing purchases tallied:', existingCounts);

  for (const plan of PLANS_SEED) {
    const docRef = db.collection('plans').doc(plan.id);
    const existingDoc = await docRef.get();
    
    // Preserve existing live counter if already set, or initialize with tallied counts
    const membersEnrolled = existingDoc.exists 
      ? (existingDoc.data().pricing?.membersEnrolled ?? existingCounts[plan.id] ?? 0)
      : (existingCounts[plan.id] ?? 0);

    const payload = {
      ...plan,
      pricing: {
        ...plan.pricing,
        membersEnrolled
      },
      updatedAt: new Date().toISOString()
    };

    await docRef.set(payload, { merge: true });
    console.log(`✓ Seeded plan: ${plan.id} (${plan.title}) -> ${membersEnrolled}/${plan.pricing.earlyBirdLimit} enrolled`);
  }

  console.log('✨ All plans successfully seeded in Firestore.');
}

seedPlans().catch(err => {
  console.error('Error seeding plans:', err);
  process.exit(1);
});
