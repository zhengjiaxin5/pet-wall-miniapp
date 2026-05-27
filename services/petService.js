const { KEYS, get, set } = require('../utils/storage');
const { toYmd } = require('../utils/date');
const config = require('../config');

const COLLECTION = 'pets';
const AUTO_MIGRATED_KEY = 'auto_migrated_to_cloud_v1';

function buildPet(pet) {
  return {
    name: pet.name,
    species: pet.species,
    gender: pet.gender,
    birthday: pet.birthday,
    note: pet.note || '',
    vaccines: [],
    dewormings: [],
    weights: [{ date: toYmd(), weight: pet.initialWeight || '' }].filter((x) => x.weight),
    createdAt: toYmd()
  };
}

function listPetsLocal() {
  return get(KEYS.PETS, []);
}

function getLocalPetsRaw() {
  return listPetsLocal();
}

function savePetsLocal(pets) {
  set(KEYS.PETS, pets);
}

async function listPetsCloud() {
  const db = wx.cloud.database();
  const res = await db.collection(COLLECTION).orderBy('createdAt', 'desc').get();
  return (res.data || []).map((p) => ({ ...p, id: p._id }));
}

async function addPetCloud(pet) {
  const db = wx.cloud.database();
  const payload = buildPet(pet);
  const res = await db.collection(COLLECTION).add({ data: payload });
  return { ...payload, id: res._id, _id: res._id };
}

async function updatePetCloud(id, updater) {
  const db = wx.cloud.database();
  const doc = await db.collection(COLLECTION).doc(id).get();
  const next = updater({ ...doc.data, id: doc.data._id });
  const { _id, _openid, id: _ignored, ...data } = next;
  await db.collection(COLLECTION).doc(id).update({ data });
  return { ...next, id };
}

async function listPets() {
  if (!config.cloudbase.useCloud) return listPetsLocal();
  return listPetsCloud();
}

async function addPet(pet) {
  if (config.cloudbase.useCloud) return addPetCloud(pet);
  const pets = listPetsLocal();
  const id = `${Date.now()}`;
  const next = { id, ...buildPet(pet) };
  pets.unshift(next);
  savePetsLocal(pets);
  return next;
}

async function getPetById(id) {
  if (config.cloudbase.useCloud) {
    const db = wx.cloud.database();
    const res = await db.collection(COLLECTION).doc(id).get();
    return { ...res.data, id: res.data._id };
  }
  return listPetsLocal().find((p) => p.id === id);
}

async function updatePet(id, updater) {
  if (config.cloudbase.useCloud) return updatePetCloud(id, updater);
  const pets = listPetsLocal();
  const idx = pets.findIndex((p) => p.id === id);
  if (idx < 0) return null;
  pets[idx] = updater(pets[idx]);
  savePetsLocal(pets);
  return pets[idx];
}

async function appendRecord(id, type, record) {
  return updatePet(id, (pet) => {
    const keyMap = {
      vaccine: 'vaccines',
      deworming: 'dewormings',
      weight: 'weights'
    };
    const target = keyMap[type];
    if (!target) return pet;
    const next = { ...pet };
    next[target] = [...(next[target] || []), record];
    return next;
  });
}

async function migrateLocalToCloud() {
  if (!config.cloudbase.useCloud) {
    throw new Error('请先在 config.js 开启 useCloud 并配置 envId');
  }
  const localPets = getLocalPetsRaw();
  const db = wx.cloud.database();
  let created = 0;

  for (const pet of localPets) {
    const { id: _id, ...data } = pet;
    await db.collection(COLLECTION).add({ data });
    created += 1;
  }
  return { created, total: localPets.length };
}

async function autoMigrateIfNeeded() {
  if (!config.cloudbase.useCloud) return { migrated: false, reason: 'cloud_disabled' };
  const hasMigrated = get(AUTO_MIGRATED_KEY, false);
  if (hasMigrated) return { migrated: false, reason: 'already_done' };

  const localPets = getLocalPetsRaw();
  if (!localPets.length) {
    set(AUTO_MIGRATED_KEY, true);
    return { migrated: false, reason: 'no_local_data' };
  }

  const db = wx.cloud.database();
  const cloudRes = await db.collection(COLLECTION).limit(1).get();
  if ((cloudRes.data || []).length > 0) {
    set(AUTO_MIGRATED_KEY, true);
    return { migrated: false, reason: 'cloud_has_data' };
  }

  const result = await migrateLocalToCloud();
  set(AUTO_MIGRATED_KEY, true);
  return { migrated: true, ...result };
}

module.exports = {
  listPets,
  addPet,
  getPetById,
  appendRecord,
  updatePet,
  migrateLocalToCloud,
  autoMigrateIfNeeded
};
