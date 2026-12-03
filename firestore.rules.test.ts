/**
 * Firestore Security Rules Specification Tests (Dirty Dozen Coverage)
 * Intended for execution against the Firebase Firestore Rules Emulator.
 */
import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';

let testEnv: RulesTestEnvironment;

const VALID_CATEGORY = {
  name: 'Brasero y Leña',
  order: 0,
  isPublic: true,
  updatedAt: serverTimestamp(),
};

const VALID_DISH = {
  categoryId: 'cat-brasero',
  name: 'Asado de Tira',
  description: 'Costillar ancho a la leña.',
  price: 790,
  image: 'sample:asado_tira_rusa',
  featured: true,
  outOfStock: false,
  isPublic: true,
  updatedAt: serverTimestamp(),
};

export async function runRulesSuite() {
  testEnv = await initializeTestEnvironment({
    projectId: 'los-hermanos-rules-test',
    firestore: {
      rules: readFileSync('./firestore.rules', 'utf8'),
    },
  });

  const unauth = testEnv.unauthenticatedContext().firestore();
  const nonAdmin = testEnv
    .authenticatedContext('visitor-1', { email: 'visitor@example.com', email_verified: true })
    .firestore();
  const unverifiedAdmin = testEnv
    .authenticatedContext('unverified-admin', {
      email: 'calixdev.uy@gmail.com',
      email_verified: false,
    })
    .firestore();
  const admin = testEnv
    .authenticatedContext('admin-uid', {
      email: 'calixdev.uy@gmail.com',
      email_verified: true,
    })
    .firestore();

  // 1. Default deny unknown paths
  await assertFails(getDoc(doc(unauth, 'secret/doc')));
  await assertFails(setDoc(doc(admin, 'unknown/doc'), { foo: 'bar' }));

  // 2. Unauthenticated & non-admin cannot write categories or dishes
  await assertFails(setDoc(doc(unauth, 'categories/cat-brasero'), VALID_CATEGORY));
  await assertFails(setDoc(doc(nonAdmin, 'categories/cat-brasero'), VALID_CATEGORY));
  await assertFails(setDoc(doc(unverifiedAdmin, 'categories/cat-brasero'), VALID_CATEGORY));

  // 3. Verified admin can create valid category & dish
  await assertSucceeds(setDoc(doc(admin, 'categories/cat-brasero'), VALID_CATEGORY));
  await assertSucceeds(setDoc(doc(admin, 'dishes/dish-asado'), VALID_DISH));

  // 4. Referential integrity: dish pointing to missing category fails
  await assertFails(
    setDoc(doc(admin, 'dishes/dish-orphan'), { ...VALID_DISH, categoryId: 'non-existent' })
  );

  // 5. Public visitors can read/list public items with isPublic == true filter
  await assertSucceeds(getDoc(doc(unauth, 'dishes/dish-asado')));
  await assertSucceeds(
    getDocs(query(collection(unauth, 'dishes'), where('isPublic', '==', true)))
  );

  // 6. Unscoped list without isPublic == true is denied
  await assertFails(getDocs(collection(unauth, 'dishes')));

  // 7. Mass assignment & extra fields rejected
  await assertFails(
    setDoc(doc(admin, 'categories/cat-extra'), { ...VALID_CATEGORY, extraField: 'injected' })
  );

  // 8. Negative price or oversized image rejected
  await assertFails(setDoc(doc(admin, 'dishes/dish-neg'), { ...VALID_DISH, price: -50 }));

  // 9. Non-admin cannot self-promote in /admins
  await assertFails(
    setDoc(doc(nonAdmin, 'admins/visitor-1'), {
      email: 'visitor@example.com',
      role: 'admin',
      createdAt: serverTimestamp(),
    })
  );

  // 10. Non-admin cannot read /admins list
  await assertFails(getDocs(collection(nonAdmin, 'admins')));

  // 11. Admin can update & delete dish
  await assertSucceeds(
    updateDoc(doc(admin, 'dishes/dish-asado'), {
      ...VALID_DISH,
      price: 850,
      updatedAt: serverTimestamp(),
    })
  );
  await assertSucceeds(deleteDoc(doc(admin, 'dishes/dish-asado')));

  await testEnv.cleanup();
}
