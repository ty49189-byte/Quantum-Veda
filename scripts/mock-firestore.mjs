export let mockDocs = [];

export function setMockPurchasesDocs(docs) {
  mockDocs = docs || [];
}

export function getFirestore(app) {
  return { type: 'mock-db' };
}

export function collection(db, name) {
  return { type: 'collection', name };
}

export function doc(db, collName, docId) {
  return { type: 'doc', collName, docId };
}

export async function getDoc(docRef) {
  return { exists: () => false, data: () => null };
}

export async function setDoc(docRef, data) {
  return true;
}

export function query(coll, ...clauses) {
  return { coll, clauses };
}

export function where(field, op, value) {
  return { field, op, value };
}

export async function getDocs(q) {
  if (globalThis.__MOCK_FIRESTORE_ERROR__) {
    throw globalThis.__MOCK_FIRESTORE_ERROR__;
  }
  return {
    docs: mockDocs.map((d) => ({
      data: () => d,
    })),
  };
}
