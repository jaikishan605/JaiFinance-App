// Local (offline) reminders using expo-notifications. Silently no-op on web.
// Dynamically imported so the module isn't pulled into the web bundle at boot.
import { Platform } from "react-native";

let Notifications: any = null;
let handlerSet = false;

async function loadModule() {
  if (Platform.OS === "web") return null;
  if (Notifications) return Notifications;
  try {
    Notifications = await import("expo-notifications");
    return Notifications;
  } catch {
    return null;
  }
}

async function ensurePermission(): Promise<boolean> {
  const N = await loadModule();
  if (!N) return false;
  try {
    if (!handlerSet) {
      N.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: false,
          shouldSetBadge: false,
        }),
      });
      handlerSet = true;
    }
    const cur = await N.getPermissionsAsync();
    if (cur.granted) return true;
    if (!cur.canAskAgain) return false;
    const req = await N.requestPermissionsAsync();
    return req.granted;
  } catch {
    return false;
  }
}

export async function scheduleReminder(title: string, body: string, dateISO: string): Promise<string | null> {
  const N = await loadModule();
  if (!N) return null;
  const ok = await ensurePermission();
  if (!ok) return null;
  const d = new Date(dateISO + "T09:00:00");
  if (d.getTime() < Date.now()) return null;
  try {
    const id = await N.scheduleNotificationAsync({
      content: { title, body },
      trigger: { type: N.SchedulableTriggerInputTypes.DATE, date: d },
    });
    return id;
  } catch {
    return null;
  }
}

export async function cancelReminder(id: string) {
  const N = await loadModule();
  if (!N) return;
  try { await N.cancelScheduledNotificationAsync(id); } catch {}
}
