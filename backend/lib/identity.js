/**
 * Identity Normalizer & Hydration Utilities
 * Quantum Veda Backend
 */

function isValidName(name) {
  if (!name || typeof name !== 'string') return false;
  const trimmed = name.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  return (
    lower !== 'anonymous disciple' &&
    lower !== 'anonymous' &&
    lower !== 'null' &&
    lower !== 'undefined'
  );
}

function deriveNameFromEmail(email) {
  if (!email || typeof email !== 'string') return '';
  const prefix = email.split('@')[0]?.trim();
  if (!prefix) return '';
  /* Convert dotted or snake or kebab cased names • e.g. "hiresh.goyal" or "quantum_veda" */
  const parts = prefix.split(/[._-]+/).filter(Boolean);
  if (parts.length > 0) {
    return parts
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
      .join(' ');
  }
  return prefix.charAt(0).toUpperCase() + prefix.slice(1);
}

function resolveUserIdentity({ data = {}, user = {}, userId = '' }) {
  const candidateEmail =
    data.userEmail ||
    data.customer?.email ||
    data.email ||
    user.email ||
    data.raw?.customer?.email ||
    '';

  const userEmail = typeof candidateEmail === 'string' ? candidateEmail.trim() : '';

  const candidatePhone =
    data.userPhone ||
    data.customer?.contact ||
    data.customer?.phone ||
    data.phone ||
    user.phone ||
    user.contact ||
    data.raw?.customer?.contact ||
    '';

  const userPhone = typeof candidatePhone === 'string' ? candidatePhone.trim() : '';

  const rawCandidateName =
    data.userName ||
    data.customer?.name ||
    data.name ||
    user.name ||
    user.displayName ||
    data.raw?.customer?.name ||
    '';

  let userName = isValidName(rawCandidateName) ? rawCandidateName.trim() : '';

  if (!userName && userEmail) {
    userName = deriveNameFromEmail(userEmail);
  }

  if (!userName) {
    userName = userId ? `User ${userId.slice(0, 8)}` : 'Customer';
  }

  const customer = {
    userId: userId || '',
    name: userName || (userId ? `User ${userId.slice(0, 8)}` : 'Customer'),
    email: userEmail || '',
    contact: userPhone || '',
    phone: userPhone || '',
  };

  return {
    userName,
    userEmail,
    userPhone,
    customer,
  };
}

async function enrichUsersWithAuth(usersMap, userIds, auth) {
  if (!auth || typeof auth.getUsers !== 'function' || !Array.isArray(userIds) || userIds.length === 0) {
    return usersMap;
  }

  /* Filter uids needing auth check */
  const uidsToFetch = userIds.filter((uid) => {
    if (!uid) return false;
    const u = usersMap.get(uid);
    if (!u) return true;
    const name = u.name || u.displayName || '';
    const email = u.email || '';
    return !name || !email || name.toLowerCase().includes('anonymous');
  });

  if (uidsToFetch.length === 0) return usersMap;

  for (let i = 0; i < uidsToFetch.length; i += 100) {
    const chunk = uidsToFetch.slice(i, i + 100);
    try {
      const res = await auth.getUsers(chunk.map((uid) => ({ uid })));
      if (res && Array.isArray(res.users)) {
        res.users.forEach((rec) => {
          const current = usersMap.get(rec.uid) || {};
          const authName = rec.displayName || '';
          const authEmail = rec.email || '';
          const authPhone = rec.phoneNumber || '';
          const authPhoto = rec.photoURL || '';

          const resolvedName = isValidName(current.name)
            ? current.name
            : (isValidName(current.displayName)
                ? current.displayName
                : (isValidName(authName) ? authName : (authEmail ? deriveNameFromEmail(authEmail) : '')));

          usersMap.set(rec.uid, {
            ...current,
            id: current.id || rec.uid,
            uid: current.uid || rec.uid,
            userId: current.userId || rec.uid,
            name: resolvedName || (rec.uid ? `User ${rec.uid.slice(0, 8)}` : 'Customer'),
            displayName: resolvedName || current.displayName || authName || '',
            email: current.email || authEmail || '',
            phone: current.phone || current.contact || authPhone || '',
            contact: current.contact || current.phone || authPhone || '',
            photoURL: current.photoURL || authPhoto || '',
          });
        });
      }
    } catch (err) {
      console.warn('[identity-normalizer] Auth batch fetch error:', err.message);
    }
  }

  return usersMap;
}

module.exports = {
  isValidName,
  deriveNameFromEmail,
  resolveUserIdentity,
  enrichUsersWithAuth,
};
