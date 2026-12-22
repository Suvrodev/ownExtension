// Runs the daily GitHub backup (time: BACKUP_HOUR in js/githubBackup.js) even when no new tab is open
import {
  BACKUP_HOUR,
  backupNow,
  getConfig,
  getLastOk,
  lastSlotTime,
  nextSlotTime,
} from "./js/githubBackup.js";

const DAILY = "daily-backup";
const RETRY = "retry-backup";

async function ensureAlarm() {
  const old = await chrome.alarms.get(DAILY);
  // keep it only if it is already set for the right hour
  if (old && new Date(old.scheduledTime).getHours() === BACKUP_HOUR) return;
  chrome.alarms.create(DAILY, {
    when: nextSlotTime(),
    periodInMinutes: 24 * 60,
  });
}

async function run() {
  const r = await backupNow();
  if (!r.ok && r.retry) chrome.alarms.create(RETRY, { delayInMinutes: 30 });
}

// Chrome was closed at backup time => backup as soon as it opens
async function catchUp() {
  if ((await getConfig()) && (await getLastOk()) < lastSlotTime()) await run();
}

chrome.alarms.onAlarm.addListener((a) => {
  if (a.name === DAILY || a.name === RETRY) run();
});
chrome.runtime.onStartup.addListener(() => {
  ensureAlarm();
  catchUp();
});
ensureAlarm();
