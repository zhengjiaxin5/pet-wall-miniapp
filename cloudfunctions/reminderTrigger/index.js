const cloud = require('wx-server-sdk');

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

function daysBetween(a, b) {
  const da = new Date(a);
  const dbb = new Date(b);
  const oneDay = 24 * 60 * 60 * 1000;
  return Math.floor((dbb - da) / oneDay);
}

function lastDate(records = []) {
  if (!records.length) return null;
  const sorted = [...records].sort((x, y) => (x.date > y.date ? -1 : 1));
  return sorted[0].date;
}

async function shouldRemind(pet, config, today) {
  const checks = [
    { key: 'vaccine', label: '疫苗提醒', interval: Number(config.vaccineIntervalDays || 365), records: pet.vaccines || [] },
    { key: 'deworming', label: '驱虫提醒', interval: Number(config.dewormingIntervalDays || 30), records: pet.dewormings || [] },
    { key: 'weight', label: '体重记录提醒', interval: Number(config.weightIntervalDays || 7), records: pet.weights || [] }
  ];
  const due = [];
  for (const item of checks) {
    const last = lastDate(item.records);
    if (!last) {
      due.push({ type: item.key, label: item.label, reason: '暂无记录' });
      continue;
    }
    const diff = daysBetween(last, today);
    if (diff >= item.interval) {
      due.push({ type: item.key, label: item.label, reason: `距上次 ${diff} 天` });
    }
  }
  return due;
}

function pickTopPriority(dueItems = []) {
  const order = { vaccine: 1, deworming: 2, weight: 3 };
  return [...dueItems].sort((a, b) => (order[a.type] || 99) - (order[b.type] || 99))[0] || null;
}

async function writeLog(log) {
  await db.collection('reminder_logs').add({ data: log });
}

exports.main = async (event = {}) => {
  const today = event.today || new Date().toISOString().slice(0, 10);
  const configRes = await db.collection('reminder_config').limit(1).get();
  const config = configRes.data[0] || {
    vaccineIntervalDays: 365,
    dewormingIntervalDays: 30,
    weightIntervalDays: 7
  };
  const petsRes = await db.collection('pets').get();
  const pets = petsRes.data || [];

  let scanned = 0;
  let generated = 0;
  const failedDetails = [];

  for (const pet of pets) {
    scanned += 1;
    const dueItems = await shouldRemind(pet, config, today);
    if (!dueItems.length) continue;
    const item = pickTopPriority(dueItems);
    if (!item) continue;
    generated += 1;

    const log = {
      petId: pet._id,
      petName: pet.name,
      openid: pet._openid || '',
      type: item.type,
      title: item.label,
      reason: item.reason,
      sent: false,
      date: today,
      createdAt: new Date()
    };

    if (event.send === true && event.templateId && pet._openid) {
      try {
        await cloud.openapi.subscribeMessage.send({
          touser: pet._openid,
          templateId: event.templateId,
          page: 'pages/reminder/reminder',
          miniprogramState: event.miniprogramState || 'formal',
          data: {
            thing1: { value: `${pet.name}的${item.label}`.slice(0, 20) },
            date2: { value: today }
          }
        });
        log.sent = true;
      } catch (e) {
        const errText = typeof e === 'string' ? e : JSON.stringify(e);
        log.error = errText;
        failedDetails.push({
          petId: pet._id,
          petName: pet.name,
          type: item.type,
          error: errText
        });
      }
    }
    await writeLog(log);
  }

  return {
    ok: true,
    scanned,
    generated,
    date: today,
    failedCount: failedDetails.length,
    failedDetails
  };
};
